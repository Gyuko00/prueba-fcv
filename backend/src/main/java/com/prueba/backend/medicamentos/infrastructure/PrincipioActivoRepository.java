package com.prueba.backend.medicamentos.infrastructure;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.medicamentos.domain.PrincipioActivo;

public interface PrincipioActivoRepository extends JpaRepository<PrincipioActivo, Long> {

    Optional<PrincipioActivo> findByNombreNormalizado(String nombreNormalizado);

    List<PrincipioActivo> findTop20ByNombreNormalizadoContainingOrderByNombre(String fragmento);
}
