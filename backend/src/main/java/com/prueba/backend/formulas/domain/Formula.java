package com.prueba.backend.formulas.domain;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.prueba.backend.pacientes.domain.Paciente;
import com.prueba.backend.shared.ConflictoException;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "formula")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Formula {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String numero;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private EstadoFormula estado;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    @Column(name = "creada_por", length = 50)
    private String creadaPor;

    @Column(name = "anulada_en")
    private Instant anuladaEn;

    @Column(name = "anulada_por", length = 50)
    private String anuladaPor;

    @Column(name = "motivo_anulacion", length = 300)
    private String motivoAnulacion;

    @Builder.Default
    @OneToMany(mappedBy = "formula", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FormulaItem> items = new ArrayList<>();

    public void anular(String usuario, String motivo, Instant instante) {
        if (estado == EstadoFormula.ANULADA) {
            throw new ConflictoException("FORMULA_YA_ANULADA", "La fórmula " + numero + " ya está anulada.");
        }
        estado = EstadoFormula.ANULADA;
        anuladaPor = usuario;
        anuladaEn = instante;
        motivoAnulacion = motivo;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Formula otra && id != null && id.equals(otra.getId());
    }

    @Override
    public int hashCode() {
        return Formula.class.hashCode();
    }
}
