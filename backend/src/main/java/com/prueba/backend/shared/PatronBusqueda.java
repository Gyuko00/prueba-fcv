package com.prueba.backend.shared;

import java.util.Locale;

public final class PatronBusqueda {

    private PatronBusqueda() {
    }

    /** Patrón LIKE "contiene" en minúsculas, con los comodines del usuario escapados (usar con escape '\'). */
    public static String contiene(String texto) {
        String escapado = texto.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escapado + "%";
    }
}
