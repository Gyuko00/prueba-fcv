package com.prueba.backend.entregas.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.entregas.domain.Entrega;

public interface EntregaRepository extends JpaRepository<Entrega, Long> {
}
