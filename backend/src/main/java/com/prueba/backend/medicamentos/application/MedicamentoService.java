package com.prueba.backend.medicamentos.application;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.formulas.infrastructure.FormulaItemRepository;
import com.prueba.backend.inventario.infrastructure.LoteRepository;
import com.prueba.backend.medicamentos.api.MedicamentoRequest;
import com.prueba.backend.medicamentos.api.MedicamentoResponse;
import com.prueba.backend.medicamentos.domain.Medicamento;
import com.prueba.backend.medicamentos.infrastructure.MedicamentoRepository;
import com.prueba.backend.shared.ConflictoException;
import com.prueba.backend.shared.PatronBusqueda;
import com.prueba.backend.shared.RecursoNoEncontradoException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MedicamentoService {

    private final MedicamentoRepository medicamentos;
    private final PrincipioActivoService principios;
    private final LoteRepository lotes;
    private final FormulaItemRepository items;

    @Transactional(readOnly = true)
    public Page<MedicamentoResponse> listar(String q, Pageable pageable) {
        Pageable orden = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("nombre"));
        Page<Medicamento> pagina = q == null || q.isBlank()
                ? medicamentos.findAll(orden)
                : medicamentos.buscar(PatronBusqueda.contiene(q), orden);
        return pagina.map(MedicamentoResponse::de);
    }

    @Transactional(readOnly = true)
    public MedicamentoResponse obtener(Long id) {
        return MedicamentoResponse.de(buscar(id));
    }

    @Transactional
    public MedicamentoResponse crear(MedicamentoRequest request) {
        String nombre = limpiar(request.nombre());
        if (medicamentos.existsByNombreIgnoreCase(nombre)) {
            throw duplicado(nombre);
        }
        Medicamento medicamento = medicamentos.save(Medicamento.builder()
                .nombre(nombre)
                .principioActivo(principios.obtenerOCrear(request.principioActivo()))
                .build());
        return MedicamentoResponse.de(medicamento);
    }

    @Transactional
    public MedicamentoResponse actualizar(Long id, MedicamentoRequest request) {
        Medicamento medicamento = buscar(id);
        String nombre = limpiar(request.nombre());
        if (medicamentos.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw duplicado(nombre);
        }
        medicamento.actualizar(nombre, principios.obtenerOCrear(request.principioActivo()));
        return MedicamentoResponse.de(medicamento);
    }

    @Transactional
    public void eliminar(Long id) {
        Medicamento medicamento = buscar(id);
        if (lotes.existsByMedicamentoId(id) || items.existsByMedicamentoId(id)) {
            throw new ConflictoException("MEDICAMENTO_EN_USO",
                    "No se puede eliminar el medicamento porque tiene lotes o fórmulas asociados.");
        }
        medicamentos.delete(medicamento);
    }

    private Medicamento buscar(Long id) {
        return medicamentos.findById(id).orElseThrow(() ->
                new RecursoNoEncontradoException("MEDICAMENTO_NO_ENCONTRADO", "El medicamento no existe."));
    }

    private static String limpiar(String nombre) {
        return nombre.trim().replaceAll("\\s+", " ");
    }

    private static ConflictoException duplicado(String nombre) {
        return new ConflictoException("MEDICAMENTO_DUPLICADO", "Ya existe un medicamento llamado \"" + nombre + "\".");
    }
}
