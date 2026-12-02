package com.prueba.backend.formulas.api;

import java.time.Instant;

import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.formulas.infrastructure.FormulaResumenView;

public record FormulaResumen(String numero, String documentoPaciente, String nombrePaciente,
        EstadoFormula estado, Instant creadaEn, long totalItems) {

    public static FormulaResumen de(FormulaResumenView v) {
        return new FormulaResumen(v.numero(), v.documentoPaciente(), v.nombrePaciente(), v.estado(),
                v.creadaEn(), v.totalItems());
    }
}
