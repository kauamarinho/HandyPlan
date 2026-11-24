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

    /**
     * O Spring põe a URL inteira nas mensagens de erro de rede, e ela contém o token do bot ("/bot<token>/getUpdates").
     * Passe por aqui qualquer mensagem de erro do Telegram antes de gravar no log.
     */
    public static String semToken(String mensagem) {
        return mensagem == null ? null : mensagem.replaceAll("/bot[^/\s\"]+/", "/bot***/");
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

    /** Limite de legenda de foto no Telegram (caracteres). */
    private static final int LEGENDA_MAX = 1024;
    /** Depois do primeiro envio, o Telegram devolve um id da capa: as próximas mensagens reaproveitam, sem reenviar a imagem. */
    private volatile String idDaCapa;

    /**
     * Mensagem com a capa azul do Handy em cima e o texto como legenda. Legenda longa demais vai em seguida,
     * numa mensagem de texto normal.
     */
    public void enviarComCapa(long chatId, String html) {
        boolean cabe = html.length() <= LEGENDA_MAX;
        String id = idDaCapa;
        JsonNode r;
        if (id != null) {
            var corpo = new java.util.HashMap<String, Object>(Map.of("chat_id", chatId, "photo", id));
            if (cabe) corpo.putAll(Map.of("caption", html, "parse_mode", "HTML"));
            r = http.post().uri("/sendPhoto").body(corpo).retrieve().body(JsonNode.class);
        } else {
            var form = new org.springframework.util.LinkedMultiValueMap<String, Object>();
            form.add("chat_id", String.valueOf(chatId));
            form.add("photo", new org.springframework.core.io.ByteArrayResource(CapaDoHandy.png()) {
                @Override
                public String getFilename() {
                    return "handy.png";
                }
            });
            if (cabe) {
                form.add("caption", html);
                form.add("parse_mode", "HTML");
            }
            r = http.post().uri("/sendPhoto").contentType(org.springframework.http.MediaType.MULTIPART_FORM_DATA).body(form).retrieve().body(JsonNode.class);
            JsonNode fotos = r == null ? null : r.path("result").path("photo");
            if (fotos != null && fotos.size() > 0) idDaCapa = fotos.get(fotos.size() - 1).path("file_id").asString(null);
        }
        if (!cabe) enviar(chatId, html);
    }

    /** Descrição do bot e o menu de comandos, para quem abre a conversa pela primeira vez. A foto só muda pelo @BotFather. */
    public void configurarPerfil() {
        http.post().uri("/setMyShortDescription")
                .body(Map.of("short_description", "O Handy, seu assistente de planejamento: mande uma tarefa e ele anota na sua agenda."))
                .retrieve().toBodilessEntity();
        http.post().uri("/setMyDescription")
                .body(Map.of("description", "Olá! Eu sou o Handy, a mãozinha do seu planejamento.\n\n"
                        + "Mande uma tarefa do jeito que você fala, como “dentista quinta às 15h”, e eu anoto na sua agenda. "
                        + "Toda manhã, às 7h, mando o resumo do seu dia.\n\nPara começar, conecte o Telegram em Plugins, no app do Handy."))
                .retrieve().toBodilessEntity();
        http.post().uri("/setMyCommands")
                .body(Map.of("commands", List.of(
                        Map.of("command", "hoje", "description", "Ver o resumo do seu dia"),
                        Map.of("command", "sair", "description", "Desconectar o Telegram do Handy"))))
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
