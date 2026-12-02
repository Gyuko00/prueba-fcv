package com.prueba.backend.inventario.api;

import java.net.URI;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.prueba.backend.inventario.application.LoteService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/lotes")
@RequiredArgsConstructor
public class LoteController {

    private final LoteService servicio;

    @GetMapping
    public Page<LoteResponse> listar(@RequestParam(required = false) Long medicamentoId, Pageable pageable) {
        return servicio.listar(medicamentoId, pageable);
    }

    @GetMapping("/{id}")
    public LoteResponse obtener(@PathVariable Long id) {
        return servicio.obtener(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('REGENTE')")
    public ResponseEntity<LoteResponse> crear(@Valid @RequestBody LoteRequest request) {
        LoteResponse creado = servicio.crear(request);
        URI ubicacion = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(creado.id()).toUri();
        return ResponseEntity.created(ubicacion).body(creado);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('REGENTE')")
    public LoteResponse corregirVencimiento(@PathVariable Long id, @Valid @RequestBody LoteUpdateRequest request) {
        return servicio.corregirVencimiento(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('REGENTE')")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        servicio.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
