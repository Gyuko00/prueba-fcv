package com.prueba.backend.medicamentos.infrastructure;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.medicamentos.domain.Medicamento;

public interface MedicamentoRepository extends JpaRepository<Medicamento, Long> {

    @Override
    @EntityGraph(attributePaths = "principioActivo")
    Page<Medicamento> findAll(Pageable pageable);

    @EntityGraph(attributePaths = "principioActivo")
    @Query("select m from Medicamento m where lower(m.nombre) like :patron escape '\\'")
    Page<Medicamento> buscar(@Param("patron") String patron, Pageable pageable);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
}
