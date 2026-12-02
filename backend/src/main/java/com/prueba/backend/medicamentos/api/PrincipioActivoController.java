package com.prueba.backend.medicamentos.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.prueba.backend.medicamentos.application.PrincipioActivoService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/principios-activos")
@RequiredArgsConstructor
public class PrincipioActivoController {

    private final PrincipioActivoService servicio;

    @GetMapping
    public List<PrincipioActivoResponse> buscar(@RequestParam(required = false) String q) {
        return servicio.buscar(q);
    }
}
