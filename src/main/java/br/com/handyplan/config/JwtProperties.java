package br.com.handyplan.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "handyplan.jwt")
public record JwtProperties(String secret, long expiracaoMinutos) {
}
