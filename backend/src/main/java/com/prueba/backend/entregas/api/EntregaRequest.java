package com.prueba.backend.entregas.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record EntregaRequest(
        @NotNull Long itemId,
        @NotNull Long loteId,
        @NotNull @Min(1) Integer cantidad) {
}
