package com.prueba.backend.medicamentos.api;

import com.prueba.backend.medicamentos.domain.PrincipioActivo;

public record PrincipioActivoResponse(Long id, String nombre) {

    public static PrincipioActivoResponse de(PrincipioActivo principio) {
        return new PrincipioActivoResponse(principio.getId(), principio.getNombre());
    }
}
