package com.prueba.backend.entregas.api;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.prueba.backend.entregas.application.EntregaService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/formulas/{numero}/entregas")
@RequiredArgsConstructor
public class EntregaController {

    private final EntregaService servicio;

    @PostMapping
    @PreAuthorize("hasAnyRole('AUXILIAR', 'REGENTE')")
    public ResponseEntity<EntregaResponse> registrar(@PathVariable String numero,
            @Valid @RequestBody EntregaRequest request, @AuthenticationPrincipal Jwt jwt) {
        Long usuarioId = ((Number) jwt.getClaim("uid")).longValue();
        EntregaResponse creada = servicio.registrar(numero, request, usuarioId, jwt.getSubject());
        URI ubicacion = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(creada.id()).toUri();
        return ResponseEntity.created(ubicacion).body(creada);
    }

    @GetMapping
    public List<EntregaResponse> historial(@PathVariable String numero) {
        return servicio.historial(numero);
    }

    @GetMapping("/{id}")
    public EntregaResponse obtener(@PathVariable String numero, @PathVariable Long id) {
        return servicio.obtener(numero, id);
    }
}
