package com.prueba.backend.inventario.infrastructure;

import org.springframework.data.jpa.repository.JpaRepository;

import com.prueba.backend.inventario.domain.Lote;

public interface LoteRepository extends JpaRepository<Lote, Long> {
}
