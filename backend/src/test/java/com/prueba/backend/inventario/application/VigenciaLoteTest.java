package com.prueba.backend.inventario.application;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.Test;

import com.prueba.backend.inventario.domain.EstadoLote;

class VigenciaLoteTest {

    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    private static final LocalDate HOY = LocalDate.of(2026, 12, 2);
    private final Clock reloj = Clock.fixed(HOY.atTime(10, 0).atZone(BOGOTA).toInstant(), BOGOTA);
    private final VigenciaLote vigencia = new VigenciaLote(reloj, 15);

    @Test
    void dadoLoteVencidoAyer_cuandoSeEvalua_entoncesEsVencido() {
        assertThat(vigencia.estado(HOY.minusDays(1))).isEqualTo(EstadoLote.VENCIDO);
    }

    @Test
    void dadoLoteQueVenceHoy_cuandoSeEvalua_entoncesEsProximoAVencer() {
        assertThat(vigencia.diasParaVencer(HOY)).isZero();
        assertThat(vigencia.estado(HOY)).isEqualTo(EstadoLote.PROXIMO_A_VENCER);
    }

    @Test
    void dadoLoteQueVenceEn14Dias_cuandoSeEvalua_entoncesEsProximoAVencer() {
        assertThat(vigencia.estado(HOY.plusDays(14))).isEqualTo(EstadoLote.PROXIMO_A_VENCER);
    }

    @Test
    void dadoLoteQueVenceEn15Dias_cuandoSeEvalua_entoncesEstaDisponible() {
        assertThat(vigencia.estado(HOY.plusDays(15))).isEqualTo(EstadoLote.DISPONIBLE);
    }
}
