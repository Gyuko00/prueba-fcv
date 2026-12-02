package com.prueba.backend.medicamentos.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "medicamento")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Medicamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nombre;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "principio_activo_id", nullable = false)
    private PrincipioActivo principioActivo;

    public void actualizar(String nombre, PrincipioActivo principioActivo) {
        this.nombre = nombre;
        this.principioActivo = principioActivo;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Medicamento otro && id != null && id.equals(otro.getId());
    }

    @Override
    public int hashCode() {
        return Medicamento.class.hashCode();
    }
}
