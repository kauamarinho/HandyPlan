package br.com.handyplan.integration.telegram;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Bot do Telegram pela Bot API (HTTPS, sem SDK). O token vem de TELEGRAM_BOT_TOKEN e o nome do bot
 * (sem @) de TELEGRAM_BOT_NOME, ambos dados pelo @BotFather. Sem token, o plugin fica indisponível.
 */
@Component
public class TelegramClient {

    /** Uma mensagem de texto recebida pelo bot. */
    public record Mensagem(long updateId, long chatId, String texto) {
    }

    private final String token;
    private final String nomeBot;
    private final RestClient http;

    public TelegramClient(@Value("${handyplan.integracoes.telegram.token:}") String token,
                          @Value("${handyplan.integracoes.telegram.bot:}") String nomeBot,
                          @Value("${handyplan.integracoes.telegram.url-base:https://api.telegram.org}") String urlBase) {
        this.token = token;
        this.nomeBot = nomeBot.startsWith("@") ? nomeBot.substring(1) : nomeBot;
        var fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(5_000);
        // O getUpdates espera até 25 s por mensagens novas (long polling)
        fabrica.setReadTimeout(35_000);
        this.http = RestClient.builder().baseUrl(urlBase + "/bot" + token).requestFactory(fabrica).build();
    }

    public boolean disponivel() {
        return !token.isBlank() && !nomeBot.isBlank();
    }

    /** Link que abre o bot no Telegram já com o código de vínculo (o app manda "/start CODIGO"). */
    public String linkDeVinculo(String codigo) {
        return "https://t.me/" + nomeBot + "?start=" + codigo;
    }

    public void enviar(long chatId, String html) {
        http.post().uri("/sendMessage")
                .body(Map.of("chat_id", chatId, "text", html, "parse_mode", "HTML", "link_preview_options", Map.of("is_disabled", true)))
                .retrieve().toBodilessEntity();
    }

    /** Mensagens de texto novas a partir de {@code offset} (long polling de até 25 s). */
    public List<Mensagem> receber(long offset) {
        JsonNode r = http.get().uri("/getUpdates?timeout=25&allowed_updates=[\"message\"]&offset={o}", offset)
                .retrieve().body(JsonNode.class);
        List<Mensagem> mensagens = new ArrayList<>();
        if (r == null) return mensagens;
        for (JsonNode u : r.path("result")) {
            JsonNode m = u.path("message");
            // Atualizações sem texto (fotos, figurinhas) também avançam o offset, com texto vazio
            mensagens.add(new Mensagem(u.path("update_id").asLong(), m.path("chat").path("id").asLong(), m.path("text").asString("")));
        }
        return mensagens;
    }
}
