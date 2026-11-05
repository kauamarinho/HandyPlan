package br.com.handyplan.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * CORS para o front em desenvolvimento (padrão: http://localhost:5173). Em produção front e API
 * ficam na mesma origem e o CORS nem entra em jogo. Lido pelo Spring Security (http.cors()).
 */
@Configuration
public class CorsConfig {

    /** Separa por vírgula, tolerando espaços ("a, b") e itens vazios. */
    static String[] parseOrigens(String valor) {
        return Arrays.stream(valor.split(","))
                .map(String::trim)
                .filter(o -> !o.isEmpty())
                .toArray(String[]::new);
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${handyplan.cors.origens}") String origens) {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOrigins(List.of(parseOrigens(origens)));
        // Métodos e cabeçalhos limitados ao que o front usa (axios com JSON + token CSRF).
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        c.setAllowedHeaders(List.of("Content-Type", "Accept", "X-XSRF-TOKEN"));
        // Cookies de sessão precisam ir junto quando o front roda em outra porta (Vite).
        c.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/**", c);
        return fonte;
    }
}
