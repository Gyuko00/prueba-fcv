package com.prueba.backend.shared;

import lombok.Getter;

@Getter
public class AutenticacionException extends RuntimeException {

    private final String codigo;

    public AutenticacionException(String codigo, String mensaje) {
        super(mensaje);
        this.codigo = codigo;
    }
}
