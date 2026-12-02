package com.prueba.backend.formulas.infrastructure;

import java.time.Instant;

import com.prueba.backend.formulas.domain.EstadoFormula;

public record FormulaResumenView(String numero, String documentoPaciente, String nombrePaciente,
        EstadoFormula estado, Instant creadaEn, long totalItems) {
}
