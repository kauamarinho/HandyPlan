package br.com.handyplan.integration.google;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class GoogleAgendaClientTest {

    @Test
    void recorrenciaDoHandyViraRegraSemanalDoGoogle() {
        assertThat(GoogleAgendaClient.regraDeRecorrencia("SEG,QUA,SEX")).isEqualTo("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR");
        assertThat(GoogleAgendaClient.regraDeRecorrencia("DOM")).isEqualTo("RRULE:FREQ=WEEKLY;BYDAY=SU");
        assertThat(GoogleAgendaClient.regraDeRecorrencia(null)).isNull();
        assertThat(GoogleAgendaClient.regraDeRecorrencia(" ")).isNull();
    }

    @Test
    void consentimentoPedeSoOEscopoDeEventosEAcessoOffline() {
        var g = new GoogleAgendaClient("id-123", "segredo", "http://localhost:8080/api/integracoes/google/retorno");
        String url = g.urlDeAutorizacao("estado-xyz");
        assertThat(url)
                .startsWith("https://accounts.google.com/o/oauth2/v2/auth?")
                .contains("client_id=id-123")
                .contains("scope=https://www.googleapis.com/auth/calendar.events")
                .contains("access_type=offline")
                .contains("state=estado-xyz");
        assertThat(new GoogleAgendaClient("", "", "").disponivel()).isFalse();
    }
}
