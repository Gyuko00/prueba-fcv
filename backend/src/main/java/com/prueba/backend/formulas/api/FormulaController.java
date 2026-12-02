package com.prueba.backend.formulas.api;

import java.net.URI;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.prueba.backend.formulas.application.FormulaService;
import com.prueba.backend.formulas.domain.EstadoFormula;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/formulas")
@RequiredArgsConstructor
public class FormulaController {

    private final FormulaService servicio;

    @GetMapping
    public Page<FormulaResumen> listar(@RequestParam(required = false) String numero,
            @RequestParam(required = false) String documento,
            @RequestParam(required = false) EstadoFormula estado, Pageable pageable) {
        return servicio.listar(numero, documento, estado, pageable);
    }

    @GetMapping("/{numero}")
    public FormulaDetalle obtener(@PathVariable String numero) {
        return servicio.obtener(numero);
    }

    @PostMapping
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<FormulaDetalle> crear(@Valid @RequestBody FormulaRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        FormulaDetalle creada = servicio.crear(request, jwt.getSubject());
        URI ubicacion = ServletUriComponentsBuilder.fromCurrentRequest().path("/{numero}")
                .buildAndExpand(creada.numero()).toUri();
        return ResponseEntity.created(ubicacion).body(creada);
    }

    @PostMapping("/{numero}/anulacion")
    @PreAuthorize("hasAnyRole('MEDICO', 'REGENTE')")
    public FormulaDetalle anular(@PathVariable String numero, @Valid @RequestBody AnulacionRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return servicio.anular(numero, request, jwt.getSubject());
    }
}
