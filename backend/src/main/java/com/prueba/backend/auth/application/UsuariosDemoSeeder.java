package com.prueba.backend.auth.application;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.prueba.backend.auth.domain.Rol;
import com.prueba.backend.auth.domain.Usuario;
import com.prueba.backend.auth.infrastructure.UsuarioRepository;

import lombok.RequiredArgsConstructor;

@Component
@Profile("dev")
@RequiredArgsConstructor
public class UsuariosDemoSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(UsuariosDemoSeeder.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.password:}")
    private String password;

    @Override
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) {
            return;
        }
        if (password == null || password.isBlank()) {
            log.warn("APP_SEED_PASSWORD no está definida: no se crean los usuarios de demo.");
            return;
        }
        String hash = passwordEncoder.encode(password);
        usuarios.saveAll(List.of(
                nuevo("auxiliar", Rol.AUXILIAR, hash),
                nuevo("regente", Rol.REGENTE, hash),
                nuevo("medico", Rol.MEDICO, hash)));
        log.info("Usuarios de demo creados: auxiliar, regente, medico.");
    }

    private static Usuario nuevo(String username, Rol rol, String hash) {
        return Usuario.builder().username(username).passwordHash(hash).rol(rol).activo(true).build();
    }
}
