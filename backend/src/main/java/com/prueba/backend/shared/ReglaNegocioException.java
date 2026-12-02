package com.prueba.backend.shared;

import java.util.Map;

import lombok.Getter;

@Getter
public class ReglaNegocioException extends RuntimeException {

    private final String codigo;
    private final Map<String, Object> extras;

    public ReglaNegocioException(String codigo, String mensaje) {
        this(codigo, mensaje, Map.of());
    }

    public ReglaNegocioException(String codigo, String mensaje, Map<String, Object> extras) {
        super(mensaje);
        this.codigo = codigo;
        this.extras = extras;
    }
}
