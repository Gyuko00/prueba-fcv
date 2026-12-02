package com.prueba.backend.inventario.application;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.entregas.infrastructure.EntregaRepository;
import com.prueba.backend.inventario.api.LoteRequest;
import com.prueba.backend.inventario.api.LoteResponse;
import com.prueba.backend.inventario.api.LoteUpdateRequest;
import com.prueba.backend.inventario.domain.Lote;
import com.prueba.backend.inventario.infrastructure.LoteRepository;
import com.prueba.backend.medicamentos.domain.Medicamento;
import com.prueba.backend.medicamentos.infrastructure.MedicamentoRepository;
import com.prueba.backend.shared.ConflictoException;
import com.prueba.backend.shared.RecursoNoEncontradoException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class LoteService {

    private final LoteRepository lotes;
    private final MedicamentoRepository medicamentos;
    private final EntregaRepository entregas;
    private final VigenciaLote vigencia;

    @Transactional(readOnly = true)
    public Page<LoteResponse> listar(Long medicamentoId, Pageable pageable) {
        Pageable orden = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by("fechaVencimiento", "id"));
        Page<Lote> pagina = medicamentoId == null
                ? lotes.findAll(orden)
                : lotes.findByMedicamentoId(medicamentoId, orden);
        return pagina.map(l -> LoteResponse.de(l, vigencia));
    }

    @Transactional(readOnly = true)
    public LoteResponse obtener(Long id) {
        return LoteResponse.de(buscar(id), vigencia);
    }

    @Transactional
    public LoteResponse crear(LoteRequest request) {
        Medicamento medicamento = medicamentos.findById(request.medicamentoId()).orElseThrow(() ->
                new RecursoNoEncontradoException("MEDICAMENTO_NO_ENCONTRADO", "El medicamento no existe."));
        if (lotes.existsByCodigo(request.codigo())) {
            throw new ConflictoException("LOTE_DUPLICADO", "Ya existe un lote con el código " + request.codigo() + ".");
        }
        Lote lote = lotes.save(Lote.builder()
                .codigo(request.codigo())
                .medicamento(medicamento)
                .fechaVencimiento(request.fechaVencimiento())
                .existencias(request.existencias())
                .build());
        return LoteResponse.de(lote, vigencia);
    }

    @Transactional
    public LoteResponse corregirVencimiento(Long id, LoteUpdateRequest request) {
        Lote lote = buscar(id);
        lote.corregirVencimiento(request.fechaVencimiento());
        return LoteResponse.de(lote, vigencia);
    }

    @Transactional
    public void eliminar(Long id) {
        Lote lote = buscar(id);
        if (entregas.existsByLoteId(id)) {
            throw new ConflictoException("LOTE_EN_USO", "No se puede eliminar el lote porque tiene entregas registradas.");
        }
        lotes.delete(lote);
    }

    private Lote buscar(Long id) {
        return lotes.findConMedicamentoById(id).orElseThrow(() ->
                new RecursoNoEncontradoException("LOTE_NO_ENCONTRADO", "El lote no existe."));
    }
}
