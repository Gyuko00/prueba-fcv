package com.prueba.backend.pacientes.domain;

import java.util.HashSet;
import java.util.Set;

import com.prueba.backend.medicamentos.domain.PrincipioActivo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "paciente")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 15)
    private String documento;

    @Column(nullable = false, length = 150)
    private String nombre;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "paciente_alergia",
            joinColumns = @JoinColumn(name = "paciente_id"),
            inverseJoinColumns = @JoinColumn(name = "principio_activo_id"))
    @Builder.Default
    private Set<PrincipioActivo> alergias = new HashSet<>();

    public void actualizar(String documento, String nombre, Set<PrincipioActivo> nuevasAlergias) {
        this.documento = documento;
        this.nombre = nombre;
        alergias.retainAll(nuevasAlergias);
        alergias.addAll(nuevasAlergias);
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Paciente otro && id != null && id.equals(otro.getId());
    }

    @Override
    public int hashCode() {
        return Paciente.class.hashCode();
    }
}
