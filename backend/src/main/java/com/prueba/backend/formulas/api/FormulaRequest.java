package com.prueba.backend.formulas.api;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record FormulaRequest(
        @NotNull @Pattern(regexp = "^[0-9]{5,15}$", message = "debe tener entre 5 y 15 dígitos") String documentoPaciente,
        @NotEmpty @Size(max = 20) List<@NotNull @Valid ItemRequest> items) {

    public record ItemRequest(
            @NotNull Long medicamentoId,
            @NotNull @Min(1) @Max(10000) Integer cantidad) {
    }
}
