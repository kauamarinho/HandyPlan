package br.com.handyplan.service.integracoes;

import br.com.handyplan.domain.StatusTarefa;
import br.com.handyplan.dto.TarefaResponse;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MensagensHandyTest {

    private static TarefaResponse tarefa(String titulo, int hora) {
        return new TarefaResponse(1L, titulo, null, OffsetDateTime.of(2026, 11, 12, hora, 0, 0, 0, ZoneOffset.ofHours(-3)), 45,
                null, null, null, null, 10, StatusTarefa.PENDENTE, null);
    }

    @Test
    void emailTemCabecalhoAzulComOHandyEAListaDoDia() {
        String html = MensagensHandy.emailResumo("Ana Souza", LocalDate.of(2026, 11, 12), List.of(tarefa("Treino", 7), tarefa("Dentista", 15)));
        assertThat(html)
                .contains("background:" + MensagensHandy.AZUL)
                .contains("src=\"cid:handy\"")
                .contains("Bom dia Ana!")
                .contains("quinta-feira, 12 de novembro")
                .contains(">07:00<").contains(">Treino")
                .contains(">15:00<").contains(">Dentista");
    }

    @Test
    void escapaOQueVemDoUsuarioNoEmailENoTelegram() {
        var perigosa = tarefa("<script>alert(1)</script>", 9);
        String email = MensagensHandy.emailResumo("<b>x</b>", LocalDate.of(2026, 11, 12), List.of(perigosa));
        String telegram = MensagensHandy.telegramResumo(LocalDate.of(2026, 11, 12), List.of(perigosa));
        assertThat(email).doesNotContain("<script>").contains("&lt;script&gt;").doesNotContain("<b>x</b>");
        assertThat(telegram).doesNotContain("<script>").contains("&lt;script&gt;");
    }

    @Test
    void diaSemTarefasTemMensagemPropria() {
        assertThat(MensagensHandy.telegramResumo(LocalDate.of(2026, 11, 12), List.of()))
                .startsWith("✋ <b>Handy</b> · resumo do dia")
                .contains("Nada marcado para hoje");
    }
}
