package br.com.handyplan.integration.llm;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;

import java.time.Duration;

/** Cria o cliente da Claude API usado pelo Handy. */
public final class ClienteAnthropic {

    private ClienteAnthropic() {
    }

    /** Sem chave devolve null: o Handy passa a usar o agente local, sem IA. */
    public static AnthropicClient criar(String chave, String urlBase) {
        if (chave == null || chave.isBlank()) return null;
        AnthropicOkHttpClient.Builder b = AnthropicOkHttpClient.builder().apiKey(chave).timeout(Duration.ofMinutes(2));
        if (urlBase != null && !urlBase.isBlank()) b.baseUrl(urlBase);
        return b.build();
    }
}
