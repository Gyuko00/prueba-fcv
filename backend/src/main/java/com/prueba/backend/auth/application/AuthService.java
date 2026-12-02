package com.prueba.backend.auth.application;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.prueba.backend.auth.api.LoginResponse;
import com.prueba.backend.auth.domain.Usuario;
import com.prueba.backend.auth.infrastructure.UsuarioRepository;
import com.prueba.backend.shared.AutenticacionException;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final Duration expiracion;
    // Para gastar el mismo tiempo de BCrypt cuando el usuario no existe y no revelarlo por latencia
    private final String hashSenuelo;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
            Clock clock, @Value("${security.jwt.expiracion}") Duration expiracion) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.expiracion = expiracion;
        this.hashSenuelo = passwordEncoder.encode("senuelo");
    }

    @Transactional(readOnly = true)
    public LoginResponse login(String username, String password) {
        Usuario usuario = usuarios.findByUsername(username).orElse(null);
        boolean coincide = passwordEncoder.matches(password,
                usuario != null ? usuario.getPasswordHash() : hashSenuelo);
        if (usuario == null || !coincide || !usuario.isActivo()) {
            throw new AutenticacionException("CREDENCIALES_INVALIDAS", "Usuario o contraseña incorrectos");
        }

        Instant ahora = clock.instant();
        Instant expiraEn = ahora.plus(expiracion);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(usuario.getUsername())
                .issuedAt(ahora)
                .expiresAt(expiraEn)
                .claim("rol", usuario.getRol().name())
                .claim("uid", usuario.getId())
                .build();
        String token = jwtEncoder.encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new LoginResponse(token, expiraEn, usuario.getUsername(), usuario.getRol());
    }
}
