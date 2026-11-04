package br.com.handyplan.config;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigParseTest {

    @Test
    void aparaEspacosEIgnoraItensVazios() {
        assertThat(CorsConfig.parseOrigens("https://a.com, https://b.com"))
                .containsExactly("https://a.com", "https://b.com");
        assertThat(CorsConfig.parseOrigens(" https://a.com ,, ,https://b.com,"))
                .containsExactly("https://a.com", "https://b.com");
        assertThat(CorsConfig.parseOrigens("http://localhost:5173")).containsExactly("http://localhost:5173");
        assertThat(CorsConfig.parseOrigens(" , ")).isEmpty();
    }
}
