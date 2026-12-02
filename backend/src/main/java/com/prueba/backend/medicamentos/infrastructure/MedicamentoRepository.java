package com.prueba.backend.medicamentos.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.medicamentos.domain.Medicamento;

public interface MedicamentoRepository extends JpaRepository<Medicamento, Long> {
}
