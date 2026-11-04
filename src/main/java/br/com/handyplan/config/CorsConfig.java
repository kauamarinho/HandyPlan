package br.com.handyplan.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

/** CORS liberado para o front (padrão: http://localhost:5173). */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final String[] origens;

    public CorsConfig(@Value("${handyplan.cors.origens}") String origens) {
        this.origens = parseOrigens(origens);
    }

    /** Separa por vírgula, tolerando espaços ("a, b") e itens vazios. */
    static String[] parseOrigens(String valor) {
        return Arrays.stream(valor.split(","))
                .map(String::trim)
                .filter(o -> !o.isEmpty())
                .toArray(String[]::new);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Métodos e cabeçalhos limitados ao que o front usa (axios com JSON).
        // Se o front passar a enviar outro cabeçalho (ex.: Authorization), inclua-o aqui.
        registry.addMapping("/**")
                .allowedOrigins(origens)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Content-Type", "Accept");
    }
}
