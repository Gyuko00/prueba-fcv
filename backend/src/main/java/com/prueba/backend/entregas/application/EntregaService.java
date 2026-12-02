package com.prueba.backend.entregas.application;

import java.time.Clock;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.auth.infrastructure.UsuarioRepository;
import com.prueba.backend.entregas.api.EntregaRequest;
import com.prueba.backend.entregas.api.EntregaResponse;
import com.prueba.backend.entregas.domain.Entrega;
import com.prueba.backend.entregas.infrastructure.EntregaRepository;
import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.formulas.domain.Formula;
import com.prueba.backend.formulas.domain.FormulaItem;
import com.prueba.backend.formulas.infrastructure.FormulaRepository;
import com.prueba.backend.formulas.infrastructure.FormulaItemRepository;
import com.prueba.backend.inventario.application.VigenciaLote;
import com.prueba.backend.inventario.domain.EstadoLote;
import com.prueba.backend.inventario.domain.Lote;
import com.prueba.backend.inventario.infrastructure.LoteRepository;
import com.prueba.backend.medicamentos.domain.PrincipioActivo;
import com.prueba.backend.pacientes.infrastructure.PacienteRepository;
import com.prueba.backend.shared.ConflictoException;
import com.prueba.backend.shared.RecursoNoEncontradoException;
import com.prueba.backend.shared.ReglaNegocioException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EntregaService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final FormulaRepository formulas;
    private final FormulaItemRepository items;
    private final LoteRepository lotes;
    private final EntregaRepository entregas;
    private final PacienteRepository pacientes;
    private final UsuarioRepository usuarios;
    private final VigenciaLote vigencia;
    private final Clock clock;

    @Transactional
    public EntregaResponse registrar(String numero, EntregaRequest request, Long usuarioId, String username) {
        // Orden de bloqueos fijo: fórmula -> ítem -> lote. La fórmula se bloquea primero para que una
        // entrega y una anulación simultáneas se serialicen; el orden único evita interbloqueos.
        Formula formula = formulas.findParaActualizarByNumero(numero).orElseThrow(() -> formulaNoEncontrada(numero));
        if (formula.getEstado() != EstadoFormula.ACTIVA) {
            throw new ConflictoException("FORMULA_ANULADA",
                    "La fórmula " + numero + " está anulada: no se pueden registrar entregas.");
        }

        FormulaItem item = items.findParaActualizar(request.itemId())
                .filter(i -> i.getFormula().getId().equals(formula.getId()))
                .orElseThrow(() -> new RecursoNoEncontradoException("ITEM_NO_ENCONTRADO",
                        "El ítem no pertenece a la fórmula " + numero + "."));
        PrincipioActivo principio = item.getMedicamento().getPrincipioActivo();
        String medicamento = item.getMedicamento().getNombre();

        if (pacientes.tieneAlergia(formula.getPaciente().getId(), principio.getId())) {
            throw new ReglaNegocioException("ALERGIA_PRINCIPIO_ACTIVO",
                    "El paciente es alérgico a " + principio.getNombre() + ". No se puede entregar " + medicamento + ".",
                    Map.of("principioActivo", principio.getNombre()));
        }

        Lote lote = lotes.findParaActualizar(request.loteId()).orElseThrow(() ->
                new RecursoNoEncontradoException("LOTE_NO_ENCONTRADO", "El lote no existe."));
        if (!lote.getMedicamento().getId().equals(item.getMedicamento().getId())) {
            throw new ReglaNegocioException("LOTE_NO_CORRESPONDE",
                    "El lote " + lote.getCodigo() + " no corresponde a " + medicamento + ".");
        }

        validarVigencia(lote);

        int cantidad = request.cantidad();
        long pendiente = Math.max(0, item.getCantidadFormulada() - item.getCantidadEntregadaLegado()
                - entregas.sumarDeItem(item.getId()));
        if (cantidad > pendiente) {
            throw new ReglaNegocioException("CANTIDAD_EXCEDE_PENDIENTE",
                    "La cantidad (" + cantidad + ") supera lo pendiente por entregar de " + medicamento + ": "
                            + pendiente + ".",
                    Map.of("pendiente", pendiente));
        }
        if (cantidad > lote.getExistencias()) {
            throw new ReglaNegocioException("EXISTENCIAS_INSUFICIENTES",
                    "El lote " + lote.getCodigo() + " solo tiene " + lote.getExistencias() + " unidades.",
                    Map.of("existencias", lote.getExistencias()));
        }

        lote.descontar(cantidad);
        Entrega entrega = entregas.save(Entrega.builder()
                .formulaItem(item)
                .lote(lote)
                .cantidad(cantidad)
                .entregadaEn(clock.instant().truncatedTo(ChronoUnit.MICROS))
                .usuario(usuarios.getReferenceById(usuarioId))
                .build());
        return new EntregaResponse(entrega.getId(), item.getId(), medicamento, lote.getCodigo(), cantidad,
                entrega.getEntregadaEn(), username, pendiente - cantidad, lote.getExistencias());
    }

    @Transactional(readOnly = true)
    public List<EntregaResponse> historial(String numero) {
        Formula formula = formulas.findByNumero(numero).orElseThrow(() -> formulaNoEncontrada(numero));
        return entregas.findHistorial(formula.getId()).stream().map(EntregaService::consultada).toList();
    }

    @Transactional(readOnly = true)
    public EntregaResponse obtener(String numero, Long id) {
        return entregas.findDeFormula(numero, id).map(EntregaService::consultada).orElseThrow(() ->
                new RecursoNoEncontradoException("ENTREGA_NO_ENCONTRADA",
                        "La entrega no existe en la fórmula " + numero + "."));
    }

    private static EntregaResponse consultada(Entrega e) {
        return new EntregaResponse(e.getId(), e.getFormulaItem().getId(),
                e.getFormulaItem().getMedicamento().getNombre(), e.getLote().getCodigo(), e.getCantidad(),
                e.getEntregadaEn(), e.getUsuario().getUsername(), null, null);
    }

    private void validarVigencia(Lote lote) {
        EstadoLote estado = vigencia.estado(lote.getFechaVencimiento());
        if (estado == EstadoLote.DISPONIBLE) {
            return;
        }
        long dias = vigencia.diasParaVencer(lote.getFechaVencimiento());
        String fecha = lote.getFechaVencimiento().format(FECHA);
        Map<String, Object> extras = Map.of("fechaVencimiento", lote.getFechaVencimiento().toString(),
                "diasParaVencer", dias);
        if (estado == EstadoLote.VENCIDO) {
            throw new ReglaNegocioException("LOTE_VENCIDO",
                    "El lote " + lote.getCodigo() + " venció el " + fecha + ". No se puede entregar.", extras);
        }
        String cuando = dias == 0 ? "vence hoy" : "vence el " + fecha + " (en " + dias + (dias == 1 ? " día)" : " días)");
        throw new ReglaNegocioException("LOTE_PROXIMO_A_VENCER",
                "El lote " + lote.getCodigo() + " " + cuando + ". No se entregan lotes con menos de "
                        + vigencia.diasMinimos() + " días de vigencia.", extras);
    }

    private static RecursoNoEncontradoException formulaNoEncontrada(String numero) {
        return new RecursoNoEncontradoException("FORMULA_NO_ENCONTRADA", "No existe la fórmula " + numero + ".");
    }
}
