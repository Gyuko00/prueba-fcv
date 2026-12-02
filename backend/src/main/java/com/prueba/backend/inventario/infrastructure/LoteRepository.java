package com.prueba.backend.inventario.infrastructure;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.inventario.domain.Lote;

import jakarta.persistence.LockModeType;

public interface LoteRepository extends JpaRepository<Lote, Long> {

    @Override
    @EntityGraph(attributePaths = "medicamento")
    Page<Lote> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "medicamento")
    Page<Lote> findByMedicamentoId(Long medicamentoId, Pageable pageable);

    @EntityGraph(attributePaths = "medicamento")
    Optional<Lote> findConMedicamentoById(Long id);

    boolean existsByCodigo(String codigo);

    boolean existsByMedicamentoId(Long medicamentoId);

    @Query("select l from Lote l join fetch l.medicamento "
            + "where l.medicamento.id in :medicamentoIds and l.existencias > 0 order by l.fechaVencimiento, l.id")
    List<Lote> findDisponibles(@Param("medicamentoIds") Collection<Long> medicamentoIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Lote l where l.id = :id")
    Optional<Lote> findParaActualizar(@Param("id") Long id);
}
