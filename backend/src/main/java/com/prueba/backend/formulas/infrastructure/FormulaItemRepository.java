package com.prueba.backend.formulas.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.formulas.domain.FormulaItem;

public interface FormulaItemRepository extends JpaRepository<FormulaItem, Long> {
}
