package com.prueba.backend.formulas.infrastructure;

import java.util.Collection;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.formulas.domain.Formula;

import jakarta.persistence.LockModeType;

public interface FormulaRepository extends JpaRepository<Formula, Long> {

    Optional<Formula> findByNumero(String numero);

    /** Primer bloqueo del orden fijo fórmula -> ítem -> lote: serializa entregas y anulaciones de la misma fórmula. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Formula f where f.numero = :numero")
    Optional<Formula> findParaActualizarByNumero(@Param("numero") String numero);

    boolean existsByPacienteId(Long pacienteId);

    @Query("select f from Formula f join fetch f.paciente p left join fetch p.alergias where f.numero = :numero")
    Optional<Formula> findDetalleByNumero(@Param("numero") String numero);

    @Query(value = """
            select new com.prueba.backend.formulas.infrastructure.FormulaResumenView(
                   f.numero, p.documento, p.nombre, f.estado, f.creadaEn,
                   (select count(i) from FormulaItem i where i.formula = f))
            from Formula f join f.paciente p
            where lower(f.numero) like :numero escape '\\'
              and p.documento like :documento escape '\\'
              and f.estado in :estados
            order by f.creadaEn desc, f.id desc
            """,
            countQuery = """
            select count(f) from Formula f join f.paciente p
            where lower(f.numero) like :numero escape '\\'
              and p.documento like :documento escape '\\'
              and f.estado in :estados
            """)
    Page<FormulaResumenView> buscar(@Param("numero") String numero, @Param("documento") String documento,
            @Param("estados") Collection<EstadoFormula> estados, Pageable pageable);

    @Query(value = "select nextval('formula_numero_seq')", nativeQuery = true)
    long siguienteSecuencia();
}
