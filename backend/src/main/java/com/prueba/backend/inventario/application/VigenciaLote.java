package com.prueba.backend.inventario.application;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.prueba.backend.inventario.domain.EstadoLote;

/** Única fuente de la regla de vigencia: la usan el listado de lotes, el detalle de la fórmula y la entrega. */
@Component
public class VigenciaLote {

    private final Clock clock;
    private final int diasMinimos;

    public VigenciaLote(Clock clock, @Value("${farmacia.entrega.dias-minimos-vigencia}") int diasMinimos) {
        this.clock = clock;
        this.diasMinimos = diasMinimos;
    }

    public long diasParaVencer(LocalDate fechaVencimiento) {
        return ChronoUnit.DAYS.between(LocalDate.now(clock), fechaVencimiento);
    }

    public EstadoLote estado(LocalDate fechaVencimiento) {
        long dias = diasParaVencer(fechaVencimiento);
        if (dias < 0) {
            return EstadoLote.VENCIDO;
        }
        return dias < diasMinimos ? EstadoLote.PROXIMO_A_VENCER : EstadoLote.DISPONIBLE;
    }

    public int diasMinimos() {
        return diasMinimos;
    }
}
