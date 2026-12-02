package com.prueba.backend.shared;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class NormalizadorTexto {

    private static final Pattern DIACRITICOS = Pattern.compile("\\p{M}+");
    private static final Pattern ESPACIOS = Pattern.compile("\\s+");

    private NormalizadorTexto() {
    }

    public static String normalizar(String texto) {
        if (texto == null) {
            return null;
        }
        String sinTildes = DIACRITICOS.matcher(Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)).replaceAll("");
        return ESPACIOS.matcher(sinTildes.toLowerCase(Locale.ROOT)).replaceAll(" ");
    }
}
