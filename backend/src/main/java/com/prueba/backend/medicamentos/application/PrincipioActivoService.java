package com.prueba.backend.medicamentos.application;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.medicamentos.api.PrincipioActivoResponse;
import com.prueba.backend.medicamentos.domain.PrincipioActivo;
import com.prueba.backend.medicamentos.infrastructure.PrincipioActivoRepository;
import com.prueba.backend.shared.NormalizadorTexto;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PrincipioActivoService {

    private final PrincipioActivoRepository repositorio;

    @Transactional
    public PrincipioActivo obtenerOCrear(String nombre) {
        String normalizado = NormalizadorTexto.normalizar(nombre);
        return repositorio.findByNombreNormalizado(normalizado)
                .orElseGet(() -> repositorio.save(PrincipioActivo.builder()
                        .nombre(nombre.trim().replaceAll("\\s+", " "))
                        .nombreNormalizado(normalizado)
                        .build()));
    }

    @Transactional(readOnly = true)
    public List<PrincipioActivoResponse> buscar(String q) {
        String fragmento = q == null ? "" : NormalizadorTexto.normalizar(q);
        return repositorio.findTop20ByNombreNormalizadoContainingOrderByNombre(fragmento).stream()
                .map(PrincipioActivoResponse::de)
                .toList();
    }
}
