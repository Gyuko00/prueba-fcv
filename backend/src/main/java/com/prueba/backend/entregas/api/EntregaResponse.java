package com.prueba.backend.entregas.api;

import java.time.Instant;

/** cantidadPendiente y existenciasLote solo se informan en la respuesta del POST; en el historial van null. */
public record EntregaResponse(Long id, Long itemId, String medicamentoNombre, String loteCodigo, int cantidad,
        Instant entregadaEn, String usuario, Long cantidadPendiente, Integer existenciasLote) {
}
