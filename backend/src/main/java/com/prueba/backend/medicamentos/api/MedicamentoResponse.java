package com.prueba.backend.medicamentos.api;

import com.prueba.backend.medicamentos.domain.Medicamento;

public record MedicamentoResponse(Long id, String nombre, PrincipioActivoResponse principioActivo) {

    public static MedicamentoResponse de(Medicamento medicamento) {
        return new MedicamentoResponse(medicamento.getId(), medicamento.getNombre(),
                PrincipioActivoResponse.de(medicamento.getPrincipioActivo()));
    }
}
