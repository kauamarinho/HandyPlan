package br.com.handyplan.service.agente;

import br.com.handyplan.domain.StatusTarefa;
import br.com.handyplan.dto.StatusRequest;
import br.com.handyplan.dto.TarefaRequest;
import br.com.handyplan.dto.TarefaResponse;
import br.com.handyplan.service.TarefaService;
import br.com.handyplan.service.agente.InterpretadorComando.Comando;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * O Handy sem IA: entende comandos de agenda ({@link InterpretadorComando}) e os executa sobre as tarefas.
 * Usado quando o servidor não tem chave de IA configurada; custa zero e responde na hora.
 * As respostas são frases curtas e naturais, pensadas para também serem lidas em voz alta.
 */
@Component
public class AgenteLocal {

    /** {@code tarefaCriadaId} é a tarefa que acabou de ser criada (o app oferece "Desfazer" para ela). */
    public record Resultado(String texto, boolean agendaAlterada, Long tarefaCriadaId) {
        public Resultado(String texto, boolean agendaAlterada) {
            this(texto, agendaAlterada, null);
        }
    }

    /** As perguntas que o Handy faz quando falta informação; a conversa seguinte junta a resposta ao pedido original. */
    static final String PERGUNTA_HORA = "Que horas devo marcar";
    static final String PERGUNTA_QUANDO = "Para quando devo marcar";

    /** Vale para a resposta do Handy: ele fez uma pergunta e espera o complemento. */
    public static boolean ehPergunta(String respostaDoHandy) {
        return respostaDoHandy != null && (respostaDoHandy.startsWith(PERGUNTA_HORA) || respostaDoHandy.startsWith(PERGUNTA_QUANDO));
    }

    private static final Locale PT = Locale.of("pt", "BR");
    private static final LocalTime INICIO_DIA = LocalTime.of(8, 0);
    private static final LocalTime FIM_DIA = LocalTime.of(22, 0);

    private final TarefaService tarefas;

    public AgenteLocal(TarefaService tarefas) {
        this.tarefas = tarefas;
    }

    public Resultado responder(Long usuarioId, ZoneId fuso, String texto) {
        LocalDateTime agora = LocalDateTime.now(fuso);
        Comando c = InterpretadorComando.interpretar(texto, agora);
        return switch (c.tipo()) {
            case SAUDACAO -> new Resultado("Oi! Eu sou o Handy. Posso marcar tarefas e achar horários livres. Também conto o que você tem no dia. "
                    + "Experimente: \"marca academia amanhã às 7h\".", false);
            case AJUDA -> new Resultado(AJUDA, false);
            case LISTAR -> new Resultado(listar(usuarioId, c.de(), c.ate(), agora.toLocalDate()), false);
            case LIVRE -> new Resultado(livre(usuarioId, c.de(), c.ate(), agora), false);
            case ORGANIZAR -> new Resultado(organizar(usuarioId, agora), false);
            case CRIAR -> criar(usuarioId, fuso, c, agora);
            case CONCLUIR -> mudarStatus(usuarioId, c, agora, StatusTarefa.CONCLUIDA);
            case CANCELAR -> mudarStatus(usuarioId, c, agora, StatusTarefa.CANCELADA);
            case REAGENDAR -> reagendar(usuarioId, fuso, c, agora);
            case DESCONHECIDO -> new Resultado("Ainda não entendi esse pedido. " + EXEMPLOS, false);
        };
    }

    private static final String EXEMPLOS = "Você pode dizer, por exemplo: \"marca dentista sexta às 15h\", "
            + "\"o que eu tenho amanhã?\" ou \"concluí a leitura\".";
    private static final String AJUDA = "Eu cuido da sua agenda. Posso criar tarefas: \"marca academia toda segunda e quarta às 7h\". "
            + "Posso dizer o que você tem: \"o que tenho hoje?\". "
            + "Também acho horários livres e concluo, cancelo ou remarco tarefas. "
            + "E dá para falar comigo pelo microfone.";

    // ---- consultas ----

    private List<TarefaResponse> ativas(Long usuarioId, LocalDate de, LocalDate ate) {
        return tarefas.listar(usuarioId, de, ate).stream()
                .filter(t -> t.status() != StatusTarefa.CANCELADA)
                .sorted(Comparator.comparing(TarefaResponse::inicio))
                .toList();
    }

    private String listar(Long usuarioId, LocalDate de, LocalDate ate, LocalDate hoje) {
        List<TarefaResponse> lista = ativas(usuarioId, de, ate);
        String quando = quando(de, ate, hoje);
        if (lista.isEmpty()) return capitalizar(quando) + " você não tem nada marcado. Quer que eu marque alguma coisa?";
        if (de.equals(ate)) {
            return capitalizar(quando) + " você tem " + contagem(lista.size()) + ": " + juntar(lista.stream().map(AgenteLocal::item).toList()) + ".";
        }
        Map<LocalDate, List<TarefaResponse>> porDia = agrupar(lista);
        List<String> dias = new ArrayList<>();
        porDia.forEach((dia, ts) -> dias.add(capitalizar(nomeDia(dia, hoje)) + ": " + juntar(ts.stream().map(AgenteLocal::item).toList())));
        return capitalizar(quando) + " você tem " + contagem(lista.size()) + ".\n" + String.join(".\n", dias) + ".";
    }

    private String livre(Long usuarioId, LocalDate de, LocalDate ate, LocalDateTime agora) {
        List<TarefaResponse> lista = ativas(usuarioId, de, ate);
        Map<LocalDate, List<TarefaResponse>> porDia = agrupar(lista);
        List<String> partes = new ArrayList<>();
        for (LocalDate dia = de; !dia.isAfter(ate); dia = dia.plusDays(1)) {
            List<LocalTime[]> janelas = janelas(dia, porDia.getOrDefault(dia, List.of()), agora, de.equals(ate) ? 30 : 60);
            if (!de.equals(ate)) janelas = janelas.stream().sorted(Comparator.comparing((LocalTime[] j) -> Duration.between(j[0], j[1])).reversed()).limit(2)
                    .sorted(Comparator.comparing((LocalTime[] j) -> j[0])).toList();
            if (janelas.isEmpty()) continue;
            String txt = juntar(janelas.stream().map(j -> "das " + hora(j[0]) + " às " + hora(j[1])).toList());
            partes.add(de.equals(ate) ? txt : capitalizar(nomeDia(dia, agora.toLocalDate())) + ": " + txt);
        }
        String quando = quando(de, ate, agora.toLocalDate());
        if (partes.isEmpty()) return capitalizar(quando) + " não sobra nenhum horário livre entre 8h e 22h.";
        if (de.equals(ate)) return capitalizar(quando) + " você está livre " + partes.getFirst() + ".";
        return "Seus melhores horários livres " + quando + ":\n" + String.join(".\n", partes) + ".";
    }

    /** Intervalos livres de pelo menos {@code minimo} minutos entre 8h e 22h (hoje, só a partir de agora). */
    private static List<LocalTime[]> janelas(LocalDate dia, List<TarefaResponse> doDia, LocalDateTime agora, int minimo) {
        LocalTime cursor = INICIO_DIA;
        if (dia.equals(agora.toLocalDate())) {
            if (!agora.toLocalTime().isBefore(FIM_DIA)) return List.of();
            LocalTime a = agora.toLocalTime().withSecond(0).withNano(0);
            LocalTime arredondado = a.getMinute() == 0 ? a : a.withMinute(0).plusHours(a.getMinute() > 30 ? 1 : 0).plusMinutes(a.getMinute() > 30 ? 0 : 30);
            if (arredondado.isAfter(cursor)) cursor = arredondado;
        }
        List<LocalTime[]> r = new ArrayList<>();
        for (TarefaResponse t : doDia) {
            LocalTime ini = t.inicio().toLocalTime();
            LocalDateTime fimDt = t.inicio().toLocalDateTime().plusMinutes(t.duracaoMin());
            LocalTime fim = fimDt.toLocalDate().isAfter(dia) ? FIM_DIA : fimDt.toLocalTime();
            if (ini.isAfter(cursor) && Duration.between(cursor, min(ini, FIM_DIA)).toMinutes() >= minimo) r.add(new LocalTime[]{cursor, min(ini, FIM_DIA)});
            if (fim.isAfter(cursor)) cursor = fim;
            if (!cursor.isBefore(FIM_DIA)) return r;
        }
        if (Duration.between(cursor, FIM_DIA).toMinutes() >= minimo) r.add(new LocalTime[]{cursor, FIM_DIA});
        return r;
    }

    private String organizar(Long usuarioId, LocalDateTime agora) {
        LocalDate hoje = agora.toLocalDate();
        LocalDate fim = hoje.plusDays(6);
        List<TarefaResponse> lista = ativas(usuarioId, hoje, fim);
        Map<LocalDate, List<TarefaResponse>> porDia = agrupar(lista);
        StringBuilder r = new StringBuilder();
        if (lista.isEmpty()) {
            r.append("Seus próximos 7 dias estão livres. ");
        } else {
            LocalDate cheio = porDia.entrySet().stream().max(Comparator.comparingInt(e -> e.getValue().size())).orElseThrow().getKey();
            long pendentes = lista.stream().filter(t -> t.status() == StatusTarefa.PENDENTE).count();
            r.append("Nos próximos 7 dias você tem ").append(contagem(lista.size()))
                    .append(" (").append(pendentes).append(pendentes == 1 ? " pendente" : " pendentes").append("). ")
                    .append("O dia mais cheio é ").append(nomeDia(cheio, hoje)).append(", com ").append(contagem(porDia.get(cheio).size())).append(". ");
        }
        // Sugere os dois maiores horários livres da semana
        List<String> sugestoes = new ArrayList<>();
        record Janela(LocalDate dia, LocalTime ini, LocalTime fim) {
        }
        List<Janela> todas = new ArrayList<>();
        for (LocalDate d = hoje; !d.isAfter(fim); d = d.plusDays(1)) {
            for (LocalTime[] j : janelas(d, porDia.getOrDefault(d, List.of()), agora, 60)) todas.add(new Janela(d, j[0], j[1]));
        }
        todas.stream().sorted(Comparator.comparing((Janela j) -> Duration.between(j.ini(), j.fim())).reversed()).limit(2)
                .forEach(j -> sugestoes.add(nomeDia(j.dia(), hoje) + " das " + hora(j.ini()) + " às " + hora(j.fim())));
        if (!sugestoes.isEmpty()) r.append("Bons horários para encaixar algo: ").append(juntar(sugestoes)).append(". ");
        r.append("É só me dizer o que quer marcar, por exemplo: \"marca estudar inglês quarta às 19h\".");
        return r.toString();
    }

    // ---- alterações ----

    private Resultado criar(Long usuarioId, ZoneId fuso, Comando c, LocalDateTime agora) {
        if (c.alvo() == null) return new Resultado("O que devo marcar? Diga, por exemplo: \"marca academia amanhã às 7h\".", false);
        LocalDate data = c.data();
        LocalTime hora = c.hora();
        List<String> avisos = new ArrayList<>();
        // Falta informação: pergunta de volta em vez de adivinhar (a resposta é juntada ao pedido na próxima mensagem)
        if (hora == null && data == null && c.recorrencia() == null) {
            return new Resultado(PERGUNTA_QUANDO + " \"" + c.alvo() + "\"? Diga o dia e a hora, por exemplo: \"amanhã às 7h\".", false);
        }
        if (hora == null) {
            return new Resultado(PERGUNTA_HORA + " \"" + c.alvo() + "\" " + nomeDia(data, agora.toLocalDate()) + "? Por exemplo: \"às 7h\".", false);
        }
        if (data == null) data = hora.isAfter(agora.toLocalTime()) ? agora.toLocalDate() : agora.toLocalDate().plusDays(1);
        int duracao = c.duracaoMin() != null ? c.duracaoMin() : 60;
        OffsetDateTime inicio = data.atTime(hora).atZone(fuso).toOffsetDateTime();

        // Conflito com algo já marcado?
        LocalDateTime ini = data.atTime(hora), fim = ini.plusMinutes(duracao);
        ativas(usuarioId, data, data).stream()
                .filter(t -> t.inicio().toLocalDateTime().isBefore(fim) && t.inicio().toLocalDateTime().plusMinutes(t.duracaoMin()).isAfter(ini))
                .findFirst()
                .ifPresent(t -> avisos.add("Atenção: nesse horário você também tem \"" + t.titulo() + "\"."));

        TarefaResponse t = tarefas.criar(usuarioId, new TarefaRequest(c.alvo(), null, inicio, duracao, c.recorrencia(), null, null, null, 0));
        // Frases curtas: o app mostra uma de cada vez
        String quando = c.recorrencia() != null
                ? descreverRecorrencia(c.recorrencia()) + ", às " + hora(hora) + ", a partir de " + nomeDia(data, agora.toLocalDate())
                : "para " + nomeDia(data, agora.toLocalDate()) + " às " + hora(hora);
        String texto = "Pronto! Marquei \"" + t.titulo() + "\" " + quando + ". Dura " + duracaoTexto(duracao) + "."
                + (avisos.isEmpty() ? "" : " " + String.join(" ", avisos));
        return new Resultado(texto, true, t.id());
    }

    private Resultado mudarStatus(Long usuarioId, Comando c, LocalDateTime agora, StatusTarefa status) {
        TarefaResponse t = encontrar(usuarioId, c.alvo(), agora);
        if (t == null) return naoAchei(c.alvo());
        tarefas.alterarStatus(usuarioId, t.id(), new StatusRequest(status));
        String feito = status == StatusTarefa.CONCLUIDA ? "Boa! Marquei \"" + t.titulo() + "\" como concluída."
                : "Certo, cancelei \"" + t.titulo() + "\".";
        return new Resultado(feito + (t.recorrencia() != null ? " Como ela se repete, vale para todas as ocorrências." : ""), true);
    }

    private Resultado reagendar(Long usuarioId, ZoneId fuso, Comando c, LocalDateTime agora) {
        TarefaResponse t = encontrar(usuarioId, c.alvo(), agora);
        if (t == null) return naoAchei(c.alvo());
        LocalDateTime atual = t.inicio().toLocalDateTime();
        LocalDate data = c.data() != null ? c.data() : atual.toLocalDate();
        LocalTime hora = c.hora() != null ? c.hora() : atual.toLocalTime();
        int duracao = c.duracaoMin() != null ? c.duracaoMin() : t.duracaoMin();
        tarefas.reagendar(usuarioId, t.id(), data.atTime(hora).atZone(fuso).toOffsetDateTime(), duracao);
        return new Resultado("Feito! \"" + t.titulo() + "\" agora é " + nomeDia(data, agora.toLocalDate()) + " às " + hora(hora) + "."
                + (t.recorrencia() != null ? " Mudei a tarefa toda, porque ela se repete." : ""), true);
    }

    private static Resultado naoAchei(String alvo) {
        if (alvo == null) return new Resultado("Qual tarefa? Diga o nome dela, por exemplo: \"concluí a leitura\".", false);
        return new Resultado("Não achei nenhuma tarefa parecida com \"" + alvo + "\" entre ontem e as próximas duas semanas.", false);
    }

    /** A tarefa cujo título mais se parece com o citado; no empate, a ocorrência mais próxima de agora. */
    private TarefaResponse encontrar(Long usuarioId, String alvo, LocalDateTime agora) {
        if (alvo == null) return null;
        List<String> procuradas = InterpretadorComando.palavras(alvo);
        String alvoNorm = InterpretadorComando.normalizar(alvo).strip();
        if (procuradas.isEmpty() && alvoNorm.isEmpty()) return null;
        LocalDate hoje = agora.toLocalDate();
        TarefaResponse melhor = null;
        double melhorNota = 0;
        for (TarefaResponse t : ativas(usuarioId, hoje.minusDays(1), hoje.plusDays(14))) {
            String titulo = InterpretadorComando.normalizar(t.titulo()).strip();
            double nota;
            if (titulo.equals(alvoNorm)) nota = 3;
            else if (titulo.contains(alvoNorm) || alvoNorm.contains(titulo)) nota = 2;
            else {
                List<String> doTitulo = InterpretadorComando.palavras(t.titulo());
                long comuns = procuradas.stream().filter(p -> doTitulo.stream().anyMatch(w -> w.startsWith(p) || p.startsWith(w))).count();
                nota = procuradas.isEmpty() ? 0 : (double) comuns / procuradas.size();
            }
            if (t.status() == StatusTarefa.PENDENTE) nota += 0.1;
            nota -= Math.min(0.09, Math.abs(Duration.between(agora, t.inicio().toLocalDateTime()).toHours()) / 10000.0);
            if (nota > melhorNota) {
                melhorNota = nota;
                melhor = t;
            }
        }
        return melhorNota >= 0.5 ? melhor : null;
    }

    // ---- textos ----

    private static Map<LocalDate, List<TarefaResponse>> agrupar(List<TarefaResponse> lista) {
        return lista.stream().collect(Collectors.groupingBy(t -> t.inicio().toLocalDate(), LinkedHashMap::new, Collectors.toList()));
    }

    private static String item(TarefaResponse t) {
        return t.titulo() + " às " + hora(t.inicio().toLocalTime()) + (t.status() == StatusTarefa.CONCLUIDA ? " (feita)" : "");
    }

    static String hora(LocalTime h) {
        return h.getMinute() == 0 ? h.getHour() + "h" : h.getHour() + "h" + String.format("%02d", h.getMinute());
    }

    private static String duracaoTexto(int min) {
        if (min < 60) return min + " minutos";
        int h = min / 60, m = min % 60;
        String horas = h == 1 ? "1 hora" : h + " horas";
        return m == 0 ? horas : horas + " e " + m + " minutos";
    }

    private static String contagem(int n) {
        return n == 1 ? "1 tarefa" : n + " tarefas";
    }

    static String nomeDia(LocalDate dia, LocalDate hoje) {
        if (dia.equals(hoje)) return "hoje";
        if (dia.equals(hoje.plusDays(1))) return "amanhã";
        if (dia.equals(hoje.minusDays(1))) return "ontem";
        String semana = dia.getDayOfWeek().getDisplayName(TextStyle.FULL, PT).replace("-feira", "");
        return semana + " (" + dia.getDayOfMonth() + "/" + dia.getMonthValue() + ")";
    }

    private static String quando(LocalDate de, LocalDate ate, LocalDate hoje) {
        if (de.equals(ate)) return nomeDia(de, hoje);
        if (de.equals(hoje)) return "nos próximos dias, até " + nomeDia(ate, hoje);
        return "de " + nomeDia(de, hoje) + " a " + nomeDia(ate, hoje);
    }

    private static String descreverRecorrencia(String rec) {
        if (rec.split(",").length == 7) return "todos os dias";
        if (rec.equals("SEG,TER,QUA,QUI,SEX")) return "de segunda a sexta";
        Map<String, String> nomes = Map.of("DOM", "domingo", "SEG", "segunda", "TER", "terça", "QUA", "quarta", "QUI", "quinta", "SEX", "sexta", "SAB", "sábado");
        List<String> dias = java.util.Arrays.stream(rec.split(",")).map(nomes::get).toList();
        return "toda " + juntar(dias);
    }

    private static String juntar(List<String> itens) {
        if (itens.size() <= 1) return String.join("", itens);
        return String.join(", ", itens.subList(0, itens.size() - 1)) + " e " + itens.getLast();
    }

    private static String capitalizar(String s) {
        return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(PT) + s.substring(1);
    }

    private static LocalTime min(LocalTime a, LocalTime b) {
        return a.isBefore(b) ? a : b;
    }
}
