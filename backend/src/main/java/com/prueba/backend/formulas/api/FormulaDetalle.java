package com.prueba.backend.formulas.api;

import java.time.Instant;
import java.util.List;

import com.prueba.backend.formulas.domain.EstadoFormula;
import com.prueba.backend.inventario.api.LoteResponse;
import com.prueba.backend.medicamentos.api.PrincipioActivoResponse;

public record FormulaDetalle(String numero, EstadoFormula estado, Instant creadaEn, String creadaPor,
        Instant anuladaEn, String anuladaPor, String motivoAnulacion, PacienteFormula paciente,
        List<ItemDetalle> items, boolean entregable) {

    public record PacienteFormula(String documento, String nombre, List<PrincipioActivoResponse> alergias) {
    }

    public record ItemDetalle(Long id, Long medicamentoId, String medicamentoNombre,
            PrincipioActivoResponse principioActivo, int cantidadFormulada, long cantidadEntregada,
            long cantidadPendiente, boolean alergia, List<LoteResponse> lotes) {
    }
}
