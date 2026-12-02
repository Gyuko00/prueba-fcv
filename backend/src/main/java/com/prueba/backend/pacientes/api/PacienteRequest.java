package com.prueba.backend.pacientes.api;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PacienteRequest(
        @NotNull @Pattern(regexp = "^[0-9]{5,15}$", message = "debe tener entre 5 y 15 dígitos") String documento,
        @NotBlank @Size(min = 2, max = 150) String nombre,
        @NotNull @Size(max = 30) List<@NotBlank @Size(max = 100) String> alergias) {
}
