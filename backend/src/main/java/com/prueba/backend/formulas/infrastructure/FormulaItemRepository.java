package com.prueba.backend.formulas.infrastructure;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.formulas.domain.FormulaItem;

import jakarta.persistence.LockModeType;

public interface FormulaItemRepository extends JpaRepository<FormulaItem, Long> {

    boolean existsByMedicamentoId(Long medicamentoId);

    @Query("select i from FormulaItem i join fetch i.medicamento m join fetch m.principioActivo "
            + "where i.formula.id = :formulaId order by i.id")
    List<FormulaItem> findConMedicamento(@Param("formulaId") Long formulaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from FormulaItem i where i.id = :id")
    Optional<FormulaItem> findParaActualizar(@Param("id") Long id);
}
