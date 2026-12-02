package com.prueba.backend.pacientes.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.pacientes.domain.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {
}
