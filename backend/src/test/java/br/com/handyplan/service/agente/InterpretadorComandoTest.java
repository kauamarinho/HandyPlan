package br.com.handyplan.service.agente;

import br.com.handyplan.service.agente.InterpretadorComando.Comando;
import br.com.handyplan.service.agente.InterpretadorComando.Tipo;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

/** "Agora" fixo: quinta-feira, 5/11/2026, 10h. */
class InterpretadorComandoTest {

    private static final LocalDateTime AGORA = LocalDateTime.of(2026, 11, 5, 10, 0);
    private static final LocalDate HOJE = AGORA.toLocalDate();

    private static Comando i(String texto) {
        return InterpretadorComando.interpretar(texto, AGORA);
    }

    @Test
    void criaComDataHoraEDuracao() {
        Comando c = i("Marca academia amanhã às 7h por 45 minutos");
        assertThat(c.tipo()).isEqualTo(Tipo.CRIAR);
        assertThat(c.alvo()).isEqualTo("Academia");
        assertThat(c.data()).isEqualTo(HOJE.plusDays(1));
        assertThat(c.hora()).isEqualTo(LocalTime.of(7, 0));
        assertThat(c.duracaoMin()).isEqualTo(45);
    }

    @Test
    void mantemAcentosEEntendeFalaNatural() {
        Comando c = i("tenho reunião com o cliente sexta às 3 da tarde");
        assertThat(c.tipo()).isEqualTo(Tipo.CRIAR);
        assertThat(c.alvo()).isEqualTo("Reunião com o cliente");
        assertThat(c.data()).isEqualTo(LocalDate.of(2026, 11, 6));
        assertThat(c.hora()).isEqualTo(LocalTime.of(15, 0));
    }

    @Test
    void horaComMinutosEDuasHorasDeDuracao() {
        Comando c = i("agende estudar inglês dia 20 às 19:30 por 2 horas");
        assertThat(c.alvo()).isEqualTo("Estudar inglês");
        assertThat(c.data()).isEqualTo(LocalDate.of(2026, 11, 20));
        assertThat(c.hora()).isEqualTo(LocalTime.of(19, 30));
        assertThat(c.duracaoMin()).isEqualTo(120);
    }

    @Test
    void intervaloDeDiasVenceTodoDia() {
        // Quinta, 5/11: a primeira ocorrência de "segunda a sexta" é hoje mesmo
        Comando c = i("marque meus estudos todo dia as 17h de segunda a sexta");
        assertThat(c.tipo()).isEqualTo(Tipo.CRIAR);
        assertThat(c.alvo()).isEqualTo("Meus estudos");
        assertThat(c.recorrencia()).isEqualTo("SEG,TER,QUA,QUI,SEX");
        assertThat(c.data()).isEqualTo(HOJE);
        assertThat(c.hora()).isEqualTo(LocalTime.of(17, 0));

        Comando academia = i("me adicione academia às 5 horas de segunda a sexta");
        assertThat(academia.alvo()).isEqualTo("Academia");
        assertThat(academia.recorrencia()).isEqualTo("SEG,TER,QUA,QUI,SEX");
        assertThat(academia.hora()).isEqualTo(LocalTime.of(17, 0));

        assertThat(i("cria aula de terça até quinta às 19h").recorrencia()).isEqualTo("TER,QUA,QUI");
        assertThat(i("cria plantão de sexta a domingo às 20h").recorrencia()).isEqualTo("DOM,SEX,SAB");
    }

    @Test
    void recorrencia() {
        Comando c = i("cria corrida toda segunda e quarta às 6h da manhã");
        assertThat(c.tipo()).isEqualTo(Tipo.CRIAR);
        assertThat(c.alvo()).isEqualTo("Corrida");
        assertThat(c.recorrencia()).isEqualTo("SEG,QUA");
        assertThat(c.data()).isEqualTo(LocalDate.of(2026, 11, 9)); // próxima segunda
        assertThat(c.hora()).isEqualTo(LocalTime.of(6, 0));

        assertThat(i("lembra de tomar remédio todos os dias às 8h").recorrencia()).isEqualTo("DOM,SEG,TER,QUA,QUI,SEX,SAB");
        assertThat(i("lembra de tomar remédio todos os dias às 8h").alvo()).isEqualTo("Tomar remédio");
    }

    @Test
    void consultas() {
        Comando hoje = i("O que eu tenho hoje?");
        assertThat(hoje.tipo()).isEqualTo(Tipo.LISTAR);
        assertThat(hoje.de()).isEqualTo(HOJE);

        Comando sexta = i("quais minhas tarefas na sexta?");
        assertThat(sexta.tipo()).isEqualTo(Tipo.LISTAR);
        assertThat(sexta.de()).isEqualTo(LocalDate.of(2026, 11, 6));

        Comando livre = i("Onde tenho tempo livre esta semana?");
        assertThat(livre.tipo()).isEqualTo(Tipo.LIVRE);
        assertThat(livre.ate()).isEqualTo(LocalDate.of(2026, 11, 8)); // domingo

        assertThat(i("Organize a minha semana").tipo()).isEqualTo(Tipo.ORGANIZAR);
        assertThat(i("qual a capital da França?").tipo()).isEqualTo(Tipo.DESCONHECIDO);
    }

    @Test
    void concluirCancelarReagendar() {
        Comando c = i("concluí a leitura");
        assertThat(c.tipo()).isEqualTo(Tipo.CONCLUIR);
        assertThat(c.alvo()).isEqualTo("Leitura");

        assertThat(i("marca a reunião como feita").tipo()).isEqualTo(Tipo.CONCLUIR);
        assertThat(i("marca a reunião como feita").alvo()).isEqualTo("Reunião");

        Comando x = i("cancela o dentista");
        assertThat(x.tipo()).isEqualTo(Tipo.CANCELAR);
        assertThat(x.alvo()).isEqualTo("Dentista");

        Comando r = i("muda a reunião para quinta às 10");
        assertThat(r.tipo()).isEqualTo(Tipo.REAGENDAR);
        assertThat(r.alvo()).isEqualTo("Reunião");
        assertThat(r.data()).isEqualTo(HOJE); // hoje já é quinta
        assertThat(r.hora()).isEqualTo(LocalTime.of(10, 0));
    }

    @Test
    void saudacaoEAjuda() {
        assertThat(i("bom dia!").tipo()).isEqualTo(Tipo.SAUDACAO);
        assertThat(i("o que você sabe fazer?").tipo()).isEqualTo(Tipo.AJUDA);
    }

    // ---- 20 frases de exemplo (agora = quinta, 5/11/2026, 10h) ----

    private static void criar(String frase, String alvo, LocalDate data, LocalTime hora) {
        Comando c = i(frase);
        assertThat(c.tipo()).as(frase).isEqualTo(Tipo.CRIAR);
        assertThat(c.alvo()).as(frase).isEqualTo(alvo);
        assertThat(c.data()).as(frase).isEqualTo(data);
        assertThat(c.hora()).as(frase).isEqualTo(hora);
    }

    @Test
    void tempoRelativoEmHorasEMinutos() {
        criar("marque a academia daqui a 5 horas", "Academia", HOJE, LocalTime.of(15, 0));
        criar("marca academia em 5 horas", "Academia", HOJE, LocalTime.of(15, 0));
        criar("me lembra de ligar para a mãe daqui a 30 minutos", "Ligar para a mãe", HOJE, LocalTime.of(10, 30));
        criar("agenda reunião dentro de 2 horas", "Reunião", HOJE, LocalTime.of(12, 0));
        criar("marca café daqui a meia hora", "Café", HOJE, LocalTime.of(10, 30));
        criar("marca estudar em 1 hora e meia", "Estudar", HOJE, LocalTime.of(11, 30));
        // passa da meia-noite: cai no dia seguinte
        criar("marca dormir em 15 horas", "Dormir", HOJE.plusDays(1), LocalTime.of(1, 0));
    }

    @Test
    void datasEHorasAbsolutasERelativas() {
        criar("marca dentista amanhã às 7", "Dentista", HOJE.plusDays(1), LocalTime.of(7, 0));
        criar("marca corrida sexta de manhã", "Corrida", LocalDate.of(2026, 11, 6), LocalTime.of(9, 0));
        criar("agenda mercado depois de amanhã às 18h30", "Mercado", HOJE.plusDays(2), LocalTime.of(18, 30));
        criar("marca prova dia 20 às 14h", "Prova", LocalDate.of(2026, 11, 20), LocalTime.of(14, 0));
        criar("marca festa 12/12 às 21h", "Festa", LocalDate.of(2026, 12, 12), LocalTime.of(21, 0));
        criar("marca yoga em 3 dias às 8h", "Yoga", HOJE.plusDays(3), LocalTime.of(8, 0));
    }

    @Test
    void recorrenciaEOutrosComandos() {
        Comando todoDia = i("marca ler todo dia às 18h");
        assertThat(todoDia.tipo()).isEqualTo(Tipo.CRIAR);
        assertThat(todoDia.recorrencia()).isEqualTo("DOM,SEG,TER,QUA,QUI,SEX,SAB");
        assertThat(todoDia.hora()).isEqualTo(LocalTime.of(18, 0));

        assertThat(i("o que eu tenho hoje?").tipo()).isEqualTo(Tipo.LISTAR);
        assertThat(i("concluí a academia").tipo()).isEqualTo(Tipo.CONCLUIR);
        assertThat(i("cancela o dentista").tipo()).isEqualTo(Tipo.CANCELAR);
        assertThat(i("passa a reunião para sexta às 10h").tipo()).isEqualTo(Tipo.REAGENDAR);
    }

    @Test
    void semHoraNemDiaFicaSemQuando() {
        Comando c = i("marca academia");
        assertThat(c.data()).isNull();
        assertThat(c.hora()).isNull();
    }
}
