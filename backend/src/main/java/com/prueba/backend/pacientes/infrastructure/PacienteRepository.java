package com.prueba.backend.pacientes.infrastructure;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.pacientes.domain.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {

    @Query("select p from Paciente p where p.documento = :q or lower(p.nombre) like :patron escape '\\'")
    Page<Paciente> buscar(@Param("q") String q, @Param("patron") String patron, Pageable pageable);

    /** Segunda consulta de la paginación: inicializa las alergias de la página sin paginar en memoria. */
    @Query("select distinct p from Paciente p left join fetch p.alergias where p.id in :ids")
    List<Paciente> cargarAlergias(@Param("ids") Collection<Long> ids);

    @EntityGraph(attributePaths = "alergias")
    Optional<Paciente> findConAlergiasById(Long id);

    Optional<Paciente> findByDocumento(String documento);

    boolean existsByDocumento(String documento);

    boolean existsByDocumentoAndIdNot(String documento, Long id);

    @Query("select count(p) > 0 from Paciente p join p.alergias a where p.id = :pacienteId and a.id = :principioActivoId")
    boolean tieneAlergia(@Param("pacienteId") Long pacienteId, @Param("principioActivoId") Long principioActivoId);
}
