package com.prueba.backend.entregas.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import com.prueba.backend.auth.infrastructure.UsuarioRepository;
import com.prueba.backend.entregas.api.EntregaRequest;
import com.prueba.backend.entregas.api.EntregaResponse;
import com.prueba.backend.entregas.domain.Entrega;
import com.prueba.backend.entregas.infrastructure.EntregaRepository;
import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.formulas.domain.Formula;
import com.prueba.backend.formulas.domain.FormulaItem;
import com.prueba.backend.formulas.infrastructure.FormulaItemRepository;
import com.prueba.backend.formulas.infrastructure.FormulaRepository;
import com.prueba.backend.inventario.application.VigenciaLote;
import com.prueba.backend.inventario.domain.Lote;
import com.prueba.backend.inventario.infrastructure.LoteRepository;
import com.prueba.backend.medicamentos.domain.Medicamento;
import com.prueba.backend.medicamentos.domain.PrincipioActivo;
import com.prueba.backend.pacientes.domain.Paciente;
import com.prueba.backend.pacientes.infrastructure.PacienteRepository;
import com.prueba.backend.shared.ConflictoException;
import com.prueba.backend.shared.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class EntregaServiceTest {

    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    private static final LocalDate HOY = LocalDate.of(2026, 12, 2);
    private static final String NUMERO = "F-1";

    @Mock FormulaRepository formulas;
    @Mock FormulaItemRepository items;
    @Mock LoteRepository lotes;
    @Mock EntregaRepository entregas;
    @Mock PacienteRepository pacientes;
    @Mock UsuarioRepository usuarios;

    private EntregaService servicio;
    private Formula formula;
    private FormulaItem item;
    private Medicamento medicamento;
    private PrincipioActivo principio;
    private Lote lote;

    @BeforeEach
    void preparar() {
        Clock reloj = Clock.fixed(HOY.atTime(10, 0).atZone(BOGOTA).toInstant(), BOGOTA);
        servicio = new EntregaService(formulas, items, lotes, entregas, pacientes, usuarios,
                new VigenciaLote(reloj, 15), reloj);

        principio = PrincipioActivo.builder().id(1L).nombre("Penicilina").nombreNormalizado("penicilina").build();
        medicamento = Medicamento.builder().id(10L).nombre("Amoxicilina").principioActivo(principio).build();
        Paciente paciente = Paciente.builder().id(5L).documento("123").nombre("Ana").build();
        formula = Formula.builder().id(100L).numero(NUMERO).paciente(paciente).estado(EstadoFormula.ACTIVA).build();
        item = FormulaItem.builder().id(200L).formula(formula).medicamento(medicamento)
                .cantidadFormulada(10).cantidadEntregadaLegado(2).build();
        lote = Lote.builder().id(300L).codigo("L-1").medicamento(medicamento)
                .fechaVencimiento(HOY.plusDays(60)).existencias(50).build();

        when(formulas.findParaActualizarByNumero(NUMERO)).thenReturn(Optional.of(formula));
        when(items.findParaActualizar(200L)).thenReturn(Optional.of(item));
        when(lotes.findParaActualizar(300L)).thenReturn(Optional.of(lote));
        when(pacientes.tieneAlergia(5L, 1L)).thenReturn(false);
        when(entregas.sumarDeItem(200L)).thenReturn(0L);
        when(entregas.save(any(Entrega.class))).thenAnswer(i -> i.getArgument(0));
    }

    private EntregaRequest pedir(int cantidad) {
        return new EntregaRequest(200L, 300L, cantidad);
    }

    private void esperarCodigo(int cantidad, String codigo) {
        assertThatThrownBy(() -> servicio.registrar(NUMERO, pedir(cantidad), 1L, "farmaceutico"))
                .isInstanceOfSatisfying(ReglaNegocioException.class, e -> assertThat(e.getCodigo()).isEqualTo(codigo));
        verify(entregas, never()).save(any());
    }

    @Test
    void dadaFormulaAnulada_cuandoSeRegistraEntrega_entoncesRechazaConFormulaAnulada() {
        Formula anulada = Formula.builder().id(100L).numero(NUMERO).paciente(formula.getPaciente())
                .estado(EstadoFormula.ANULADA).build();
        when(formulas.findParaActualizarByNumero(NUMERO)).thenReturn(Optional.of(anulada));

        assertThatThrownBy(() -> servicio.registrar(NUMERO, pedir(1), 1L, "farmaceutico"))
                .isInstanceOfSatisfying(ConflictoException.class,
                        e -> assertThat(e.getCodigo()).isEqualTo("FORMULA_ANULADA"));
        verify(entregas, never()).save(any());
    }

    @Test
    void dadoPacienteAlergicoAlPrincipioActivo_cuandoSeRegistraEntrega_entoncesRechazaPorAlergia() {
        when(pacientes.tieneAlergia(5L, 1L)).thenReturn(true);
        esperarCodigo(1, "ALERGIA_PRINCIPIO_ACTIVO");
    }

    @Test
    void dadoLoteDeOtroMedicamento_cuandoSeRegistraEntrega_entoncesRechazaLoteNoCorresponde() {
        Medicamento otro = Medicamento.builder().id(11L).nombre("Otro").principioActivo(principio).build();
        Lote ajeno = Lote.builder().id(300L).codigo("L-2").medicamento(otro)
                .fechaVencimiento(HOY.plusDays(60)).existencias(50).build();
        when(lotes.findParaActualizar(300L)).thenReturn(Optional.of(ajeno));
        esperarCodigo(1, "LOTE_NO_CORRESPONDE");
    }

    @Test
    void dadoLegadoYEntregasPrevias_cuandoLaCantidadSuperaElPendiente_entoncesRechazaCantidadExcedePendiente() {
        // formulada 10, legado 2, entregadas 3 -> pendiente 5; se piden 6
        when(entregas.sumarDeItem(200L)).thenReturn(3L);
        esperarCodigo(6, "CANTIDAD_EXCEDE_PENDIENTE");
    }

    @Test
    void dadaCantidadMayorQueExistencias_cuandoSeRegistraEntrega_entoncesRechazaExistenciasInsuficientes() {
        Lote pocoStock = Lote.builder().id(300L).codigo("L-1").medicamento(medicamento)
                .fechaVencimiento(HOY.plusDays(60)).existencias(3).build();
        when(lotes.findParaActualizar(300L)).thenReturn(Optional.of(pocoStock));
        esperarCodigo(4, "EXISTENCIAS_INSUFICIENTES");
    }

    @Test
    void dadaEntregaValida_cuandoSeRegistra_entoncesDescuentaExistenciasYGuardaEntrega() {
        when(entregas.sumarDeItem(200L)).thenReturn(3L); // pendiente = 10 - 2 - 3 = 5

        EntregaResponse r = servicio.registrar(NUMERO, pedir(4), 1L, "farmaceutico");

        assertThat(lote.getExistencias()).isEqualTo(46);
        verify(entregas).save(any(Entrega.class));
        assertThat(r.cantidad()).isEqualTo(4);
    }
}
