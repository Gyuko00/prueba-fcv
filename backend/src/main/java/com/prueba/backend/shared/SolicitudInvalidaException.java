package com.prueba.backend.shared;

import lombok.Getter;

@Getter
public class SolicitudInvalidaException extends RuntimeException {

    private final String codigo;

    public SolicitudInvalidaException(String codigo, String mensaje) {
        super(mensaje);
        this.codigo = codigo;
    }
}
