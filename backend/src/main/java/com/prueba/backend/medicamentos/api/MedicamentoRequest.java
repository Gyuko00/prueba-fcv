package com.prueba.backend.medicamentos.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MedicamentoRequest(
        @NotBlank @Size(min = 2, max = 150) String nombre,
        @NotBlank @Size(max = 100) String principioActivo) {
}
