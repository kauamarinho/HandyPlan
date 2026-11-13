package br.com.handyplan.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;

import jakarta.annotation.PostConstruct;
import java.util.List;
import java.util.Map;

/** Liga a cifra com a chave do ambiente e, ao subir, cifra os segredos que ainda estão em texto puro no banco. */
@Configuration
public class CifraConfig {

    private static final Logger log = LoggerFactory.getLogger(CifraConfig.class);

    private final String chave;
    private final JdbcTemplate jdbc;

    public CifraConfig(@Value("${handyplan.seguranca.chave-cifra:}") String chave, JdbcTemplate jdbc) {
        this.chave = chave;
        this.jdbc = jdbc;
    }

    @PostConstruct
    void configurar() {
        CifraDeSegredos.configurar(chave);
        if (!CifraDeSegredos.ativa()) {
            log.warn("HANDYPLAN_CHAVE_CIFRA não configurada: os tokens dos plugins ficam em texto puro no banco");
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    void cifrarSegredosAntigos() {
        if (!CifraDeSegredos.ativa()) return;
        List<Map<String, Object>> pendentes = jdbc.queryForList(
                "SELECT id, google_refresh_token FROM integracoes WHERE google_refresh_token IS NOT NULL AND google_refresh_token NOT LIKE 'enc:v1:%'");
        for (Map<String, Object> linha : pendentes) {
            jdbc.update("UPDATE integracoes SET google_refresh_token = ? WHERE id = ?",
                    CifraDeSegredos.cifrar((String) linha.get("google_refresh_token")), linha.get("id"));
        }
        if (!pendentes.isEmpty()) log.info("{} segredo(s) de plugin cifrado(s) no banco", pendentes.size());
    }
}
