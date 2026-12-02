package com.prueba.backend.formulas.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.formulas.domain.Formula;

public interface FormulaRepository extends JpaRepository<Formula, Long> {
}
