package com.prueba.backend.pacientes.application;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.formulas.infrastructure.FormulaRepository;
import com.prueba.backend.medicamentos.application.PrincipioActivoService;
import com.prueba.backend.medicamentos.domain.PrincipioActivo;
import com.prueba.backend.pacientes.api.PacienteRequest;
import com.prueba.backend.pacientes.api.PacienteResponse;
import com.prueba.backend.pacientes.domain.Paciente;
import com.prueba.backend.pacientes.infrastructure.PacienteRepository;
import com.prueba.backend.shared.ConflictoException;
import com.prueba.backend.shared.PatronBusqueda;
import com.prueba.backend.shared.RecursoNoEncontradoException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PacienteService {

    private final PacienteRepository pacientes;
    private final PrincipioActivoService principios;
    private final FormulaRepository formulas;

    @Transactional(readOnly = true)
    public Page<PacienteResponse> listar(String q, Pageable pageable) {
        Pageable orden = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("nombre", "id"));
        Page<Paciente> pagina = q == null || q.isBlank()
                ? pacientes.findAll(orden)
                : pacientes.buscar(q.trim(), PatronBusqueda.contiene(q), orden);
        List<Long> ids = pagina.getContent().stream().map(Paciente::getId).toList();
        if (!ids.isEmpty()) {
            pacientes.cargarAlergias(ids);
        }
        return pagina.map(PacienteResponse::de);
    }

    @Transactional(readOnly = true)
    public PacienteResponse obtener(Long id) {
        return PacienteResponse.de(buscar(id));
    }

    @Transactional
    public PacienteResponse crear(PacienteRequest request) {
        if (pacientes.existsByDocumento(request.documento())) {
            throw duplicado(request.documento());
        }
        Paciente paciente = Paciente.builder()
                .documento(request.documento())
                .nombre(limpiar(request.nombre()))
                .alergias(resolverAlergias(request.alergias()))
                .build();
        return PacienteResponse.de(pacientes.save(paciente));
    }

    @Transactional
    public PacienteResponse actualizar(Long id, PacienteRequest request) {
        Paciente paciente = buscar(id);
        if (pacientes.existsByDocumentoAndIdNot(request.documento(), id)) {
            throw duplicado(request.documento());
        }
        paciente.actualizar(request.documento(), limpiar(request.nombre()), resolverAlergias(request.alergias()));
        return PacienteResponse.de(paciente);
    }

    @Transactional
    public void eliminar(Long id) {
        Paciente paciente = buscar(id);
        if (formulas.existsByPacienteId(id)) {
            throw new ConflictoException("PACIENTE_EN_USO",
                    "No se puede eliminar el paciente porque tiene fórmulas registradas.");
        }
        pacientes.delete(paciente);
    }

    private Paciente buscar(Long id) {
        return pacientes.findConAlergiasById(id).orElseThrow(() ->
                new RecursoNoEncontradoException("PACIENTE_NO_ENCONTRADO", "El paciente no existe."));
    }

    private Set<PrincipioActivo> resolverAlergias(List<String> nombres) {
        Set<PrincipioActivo> resultado = new HashSet<>();
        nombres.forEach(nombre -> resultado.add(principios.obtenerOCrear(nombre)));
        return resultado;
    }

    private static String limpiar(String nombre) {
        return nombre.trim().replaceAll("\\s+", " ");
    }

    private static ConflictoException duplicado(String documento) {
        return new ConflictoException("PACIENTE_DUPLICADO", "Ya existe un paciente con el documento " + documento + ".");
    }
}
