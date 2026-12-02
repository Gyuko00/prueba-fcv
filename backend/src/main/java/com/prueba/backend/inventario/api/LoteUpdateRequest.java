package com.prueba.backend.inventario.api;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

public record LoteUpdateRequest(@NotNull LocalDate fechaVencimiento) {
}
