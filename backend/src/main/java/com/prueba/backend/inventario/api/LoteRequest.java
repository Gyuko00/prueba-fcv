package com.prueba.backend.inventario.api;

import java.time.LocalDate;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record LoteRequest(
        @NotNull @Pattern(regexp = "^[A-Z0-9-]{3,30}$", message = "debe tener 3 a 30 caracteres: mayúsculas, números o guion") String codigo,
        @NotNull Long medicamentoId,
        @NotNull LocalDate fechaVencimiento,
        @NotNull @Min(0) Integer existencias) {
}
