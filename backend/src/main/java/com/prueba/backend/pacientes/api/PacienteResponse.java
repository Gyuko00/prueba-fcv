package com.prueba.backend.pacientes.api;

import java.util.Comparator;
import java.util.List;

import com.prueba.backend.medicamentos.api.PrincipioActivoResponse;
import com.prueba.backend.pacientes.domain.Paciente;

public record PacienteResponse(Long id, String documento, String nombre, List<PrincipioActivoResponse> alergias) {

    public static PacienteResponse de(Paciente paciente) {
        List<PrincipioActivoResponse> alergias = paciente.getAlergias().stream()
                .map(PrincipioActivoResponse::de)
                .sorted(Comparator.comparing(PrincipioActivoResponse::nombre))
                .toList();
        return new PacienteResponse(paciente.getId(), paciente.getDocumento(), paciente.getNombre(), alergias);
    }
}
