package com.prueba.backend.shared;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ClockConfig {

    @Bean
    Clock clock(@Value("${farmacia.zona-horaria}") String zona) {
        return Clock.system(ZoneId.of(zona));
    }
}
