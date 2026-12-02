package com.prueba.backend.formulas.application;

import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.entregas.infrastructure.EntregaRepository;
import com.prueba.backend.formulas.api.AnulacionRequest;
import com.prueba.backend.formulas.api.FormulaDetalle;
import com.prueba.backend.formulas.api.FormulaDetalle.ItemDetalle;
import com.prueba.backend.formulas.api.FormulaDetalle.PacienteFormula;
import com.prueba.backend.formulas.api.FormulaRequest;
import com.prueba.backend.formulas.api.FormulaResumen;
import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.formulas.domain.Formula;
import com.prueba.backend.formulas.domain.FormulaItem;
import com.prueba.backend.formulas.infrastructure.FormulaItemRepository;
import com.prueba.backend.formulas.infrastructure.FormulaRepository;
import com.prueba.backend.inventario.api.LoteResponse;
import com.prueba.backend.inventario.application.VigenciaLote;
import com.prueba.backend.inventario.infrastructure.LoteRepository;
import com.prueba.backend.medicamentos.api.PrincipioActivoResponse;
import com.prueba.backend.medicamentos.domain.Medicamento;
import com.prueba.backend.medicamentos.domain.PrincipioActivo;
import com.prueba.backend.medicamentos.infrastructure.MedicamentoRepository;
import com.prueba.backend.pacientes.domain.Paciente;
import com.prueba.backend.pacientes.infrastructure.PacienteRepository;
import com.prueba.backend.shared.PatronBusqueda;
import com.prueba.backend.shared.RecursoNoEncontradoException;
import com.prueba.backend.shared.SolicitudInvalidaException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class FormulaService {

    private final FormulaRepository formulas;
    private final FormulaItemRepository items;
    private final PacienteRepository pacientes;
    private final MedicamentoRepository medicamentos;
    private final LoteRepository lotes;
    private final EntregaRepository entregas;
    private final VigenciaLote vigencia;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Page<FormulaResumen> listar(String numero, String documento, EstadoFormula estado, Pageable pageable) {
        List<EstadoFormula> estados = estado == null ? Arrays.asList(EstadoFormula.values()) : List.of(estado);
        return formulas.buscar(
                PatronBusqueda.contiene(numero == null ? "" : numero),
                PatronBusqueda.contiene(documento == null ? "" : documento),
                estados,
                PageRequest.of(pageable.getPageNumber(), pageable.getPageSize()))
                .map(FormulaResumen::de);
    }

    @Transactional(readOnly = true)
    public FormulaDetalle obtener(String numero) {
        return detalle(numero);
    }

    @Transactional
    public FormulaDetalle crear(FormulaRequest request, String username) {
        Set<Long> ids = new HashSet<>();
        for (FormulaRequest.ItemRequest item : request.items()) {
            if (!ids.add(item.medicamentoId())) {
                throw new SolicitudInvalidaException("MEDICAMENTO_REPETIDO",
                        "El medicamento con id " + item.medicamentoId() + " está repetido en la fórmula.");
            }
        }
        Paciente paciente = pacientes.findByDocumento(request.documentoPaciente()).orElseThrow(() ->
                new RecursoNoEncontradoException("PACIENTE_NO_ENCONTRADO",
                        "No existe un paciente con el documento " + request.documentoPaciente() + "."));
        Map<Long, Medicamento> catalogo = medicamentos.findAllById(ids).stream()
                .collect(Collectors.toMap(Medicamento::getId, Function.identity()));
        if (catalogo.size() != ids.size()) {
            throw new RecursoNoEncontradoException("MEDICAMENTO_NO_ENCONTRADO", "Uno de los medicamentos no existe.");
        }

        String numero = "F-" + formulas.siguienteSecuencia();
        Formula formula = Formula.builder()
                .numero(numero)
                .paciente(paciente)
                .estado(EstadoFormula.ACTIVA)
                .creadaEn(clock.instant().truncatedTo(ChronoUnit.MICROS))
                .creadaPor(username)
                .build();
        for (FormulaRequest.ItemRequest item : request.items()) {
            formula.getItems().add(FormulaItem.builder()
                    .formula(formula)
                    .medicamento(catalogo.get(item.medicamentoId()))
                    .cantidadFormulada(item.cantidad())
                    .build());
        }
        formulas.save(formula);
        return detalle(numero);
    }

    @Transactional
    public FormulaDetalle anular(String numero, AnulacionRequest request, String username) {
        // Orden de bloqueos: fórmula -> ítem -> lote (igual que en EntregaService.registrar).
        Formula formula = formulas.findParaActualizarByNumero(numero).orElseThrow(() -> noEncontrada(numero));
        formula.anular(username, request.motivo().trim(), clock.instant().truncatedTo(ChronoUnit.MICROS));
        return detalle(numero);
    }

    private FormulaDetalle detalle(String numero) {
        Formula formula = formulas.findDetalleByNumero(numero).orElseThrow(() -> noEncontrada(numero));
        Paciente paciente = formula.getPaciente();
        List<FormulaItem> lineas = items.findConMedicamento(formula.getId());

        Map<Long, Long> entregado = entregas.sumarPorItem(lineas.stream().map(FormulaItem::getId).toList()).stream()
                .collect(Collectors.toMap(e -> e.getItemId(), e -> e.getTotal()));
        Map<Long, List<LoteResponse>> lotesPorMedicamento = lotes
                .findDisponibles(lineas.stream().map(i -> i.getMedicamento().getId()).toList()).stream()
                .collect(Collectors.groupingBy(l -> l.getMedicamento().getId(),
                        Collectors.mapping(l -> LoteResponse.de(l, vigencia), Collectors.toList())));
        Set<Long> alergias = paciente.getAlergias().stream().map(PrincipioActivo::getId).collect(Collectors.toSet());

        List<ItemDetalle> detalles = lineas.stream().map(i -> {
            Medicamento m = i.getMedicamento();
            long total = i.getCantidadEntregadaLegado() + entregado.getOrDefault(i.getId(), 0L);
            return new ItemDetalle(i.getId(), m.getId(), m.getNombre(), PrincipioActivoResponse.de(m.getPrincipioActivo()),
                    i.getCantidadFormulada(), total, Math.max(0, i.getCantidadFormulada() - total),
                    alergias.contains(m.getPrincipioActivo().getId()),
                    lotesPorMedicamento.getOrDefault(m.getId(), List.of()));
        }).toList();

        List<PrincipioActivoResponse> alergiasPaciente = paciente.getAlergias().stream()
                .map(PrincipioActivoResponse::de)
                .sorted(Comparator.comparing(PrincipioActivoResponse::nombre))
                .toList();
        return new FormulaDetalle(formula.getNumero(), formula.getEstado(), formula.getCreadaEn(),
                formula.getCreadaPor(), formula.getAnuladaEn(), formula.getAnuladaPor(), formula.getMotivoAnulacion(),
                new PacienteFormula(paciente.getDocumento(), paciente.getNombre(), alergiasPaciente),
                detalles, formula.getEstado() == EstadoFormula.ACTIVA);
    }

    private static RecursoNoEncontradoException noEncontrada(String numero) {
        return new RecursoNoEncontradoException("FORMULA_NO_ENCONTRADA", "No existe la fórmula " + numero + ".");
    }
}
