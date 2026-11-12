package br.com.handyplan.integration.google;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Google Agenda por OAuth 2.0 (fluxo de código de autorização, sem SDK). Pede só o escopo calendar.events:
 * o Handy cria eventos, não lê o resto da conta. Credenciais de um cliente OAuth "Aplicativo da Web" do Google Cloud:
 * GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_REDIRECT_URI (a mesma cadastrada no Google).
 */
@Component
public class GoogleAgendaClient {

    static final String ESCOPO = "https://www.googleapis.com/auth/calendar.events";
    /** "Mirtilo", o azul do Google Agenda: os eventos do Handy aparecem em azul */
    static final String COR_AZUL = "9";

    private final String clienteId;
    private final String segredo;
    private final String retorno;
    private final RestClient http;

    public GoogleAgendaClient(@Value("${handyplan.integracoes.google.cliente-id:}") String clienteId,
                              @Value("${handyplan.integracoes.google.segredo:}") String segredo,
                              @Value("${handyplan.integracoes.google.retorno:}") String retorno) {
        this.clienteId = clienteId;
        this.segredo = segredo;
        this.retorno = retorno;
        var fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(5_000);
        fabrica.setReadTimeout(10_000);
        this.http = RestClient.builder().requestFactory(fabrica).build();
    }

    public boolean disponivel() {
        return !clienteId.isBlank() && !segredo.isBlank() && !retorno.isBlank();
    }

    /** Página de consentimento do Google; {@code estado} volta igual no retorno e evita CSRF. */
    public String urlDeAutorizacao(String estado) {
        return UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("client_id", clienteId)
                .queryParam("redirect_uri", retorno)
                .queryParam("response_type", "code")
                .queryParam("scope", ESCOPO)
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", estado)
                .encode().toUriString();
    }

    /** Troca o código do retorno pelo refresh token (que fica guardado para criar eventos depois). */
    public String trocarCodigo(String codigo) {
        JsonNode r = token(Map.of("code", codigo, "redirect_uri", retorno, "grant_type", "authorization_code"));
        String refresh = r.path("refresh_token").asString(null);
        if (refresh == null) throw new IllegalStateException("O Google não devolveu o acesso offline");
        return refresh;
    }

    /** Cria o evento da tarefa no calendário principal, em azul, com a recorrência semanal se houver. */
    public void criarEvento(String refreshToken, String titulo, String descricao, OffsetDateTime inicio, int duracaoMin, String recorrencia, ZoneId fuso) {
        String acesso = token(Map.of("refresh_token", refreshToken, "grant_type", "refresh_token")).path("access_token").asString();
        var formato = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        Map<String, Object> evento = new HashMap<>();
        evento.put("summary", titulo);
        evento.put("description", (descricao == null || descricao.isBlank() ? "" : descricao + "\n\n") + "Criado pelo Handy");
        evento.put("colorId", COR_AZUL);
        evento.put("start", Map.of("dateTime", inicio.atZoneSameInstant(fuso).toLocalDateTime().format(formato), "timeZone", fuso.getId()));
        evento.put("end", Map.of("dateTime", inicio.plusMinutes(duracaoMin).atZoneSameInstant(fuso).toLocalDateTime().format(formato), "timeZone", fuso.getId()));
        String regra = regraDeRecorrencia(recorrencia);
        if (regra != null) evento.put("recurrence", List.of(regra));
        http.post().uri("https://www.googleapis.com/calendar/v3/calendars/primary/events")
                .header("Authorization", "Bearer " + acesso)
                .contentType(MediaType.APPLICATION_JSON)
                .body(evento)
                .retrieve().toBodilessEntity();
    }

    /** "SEG,QUA" do Handy vira "RRULE:FREQ=WEEKLY;BYDAY=MO,WE" do Google; nula se a tarefa não se repete. */
    static String regraDeRecorrencia(String recorrencia) {
        if (recorrencia == null || recorrencia.isBlank()) return null;
        Map<String, String> dias = Map.of("DOM", "SU", "SEG", "MO", "TER", "TU", "QUA", "WE", "QUI", "TH", "SEX", "FR", "SAB", "SA");
        List<String> byday = java.util.Arrays.stream(recorrencia.split(",")).map(String::trim).map(dias::get).filter(java.util.Objects::nonNull).toList();
        return byday.isEmpty() ? null : "RRULE:FREQ=WEEKLY;BYDAY=" + String.join(",", byday);
    }

    private JsonNode token(Map<String, String> campos) {
        var form = new LinkedMultiValueMap<String, String>();
        campos.forEach(form::add);
        form.add("client_id", clienteId);
        form.add("client_secret", segredo);
        JsonNode r = http.post().uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve().body(JsonNode.class);
        if (r == null) throw new IllegalStateException("Resposta vazia do Google");
        return r;
    }
}
