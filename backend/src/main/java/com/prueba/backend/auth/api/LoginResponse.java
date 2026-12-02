package com.prueba.backend.auth.api;

import java.time.Instant;

import com.prueba.backend.auth.domain.Rol;

public record LoginResponse(String token, Instant expiraEn, String username, Rol rol) {
}
