package com.prueba.backend.inventario.api;

import java.time.LocalDate;

import com.prueba.backend.inventario.application.VigenciaLote;
import com.prueba.backend.inventario.domain.EstadoLote;
import com.prueba.backend.inventario.domain.Lote;

public record LoteResponse(Long id, String codigo, Long medicamentoId, String medicamentoNombre,
        LocalDate fechaVencimiento, int existencias, EstadoLote estado, long diasParaVencer) {

    public static LoteResponse de(Lote lote, VigenciaLote vigencia) {
        return new LoteResponse(lote.getId(), lote.getCodigo(), lote.getMedicamento().getId(),
                lote.getMedicamento().getNombre(), lote.getFechaVencimiento(), lote.getExistencias(),
                vigencia.estado(lote.getFechaVencimiento()), vigencia.diasParaVencer(lote.getFechaVencimiento()));
    }
}
