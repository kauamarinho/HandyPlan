package br.com.handyplan.service.agente;

import java.text.Normalizer;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Entende comandos de agenda em português, sem IA: "marca academia amanhã às 7h", "o que tenho na sexta?",
 * "concluí a leitura", "muda a reunião para quinta às 10". Funciona bem com texto vindo de reconhecimento de voz.
 *
 * <p>O texto é normalizado caractere a caractere (minúsculas, sem acento), mantendo o mesmo tamanho do original:
 * assim os trechos reconhecidos (data, hora, duração...) podem ser recortados do texto original, e o que sobra
 * vira o título da tarefa, com os acentos preservados.
 */
public final class InterpretadorComando {

    public enum Tipo { SAUDACAO, AJUDA, LISTAR, LIVRE, ORGANIZAR, CRIAR, CONCLUIR, CANCELAR, REAGENDAR, DESCONHECIDO }

    /**
     * @param alvo        título da nova tarefa (CRIAR) ou nome da tarefa existente (CONCLUIR, CANCELAR, REAGENDAR)
     * @param data        data citada, se houver
     * @param hora        hora citada, se houver
     * @param duracaoMin  duração citada, se houver
     * @param recorrencia dias da semana (ex.: "SEG,QUA"), se houver
     * @param de          início do período consultado (LISTAR, LIVRE, ORGANIZAR)
     * @param ate         fim do período consultado, inclusive
     */
    public record Comando(Tipo tipo, String alvo, LocalDate data, LocalTime hora, Integer duracaoMin,
                          String recorrencia, LocalDate de, LocalDate ate) {
    }

    private static final String DIA = "(?:segunda|terca|quarta|quinta|sexta)s?(?:-feiras?| feiras?)?|sabados?|domingos?";
    private static final Map<String, DayOfWeek> DIAS = Map.of(
            "segunda", DayOfWeek.MONDAY, "terca", DayOfWeek.TUESDAY, "quarta", DayOfWeek.WEDNESDAY,
            "quinta", DayOfWeek.THURSDAY, "sexta", DayOfWeek.FRIDAY, "sabado", DayOfWeek.SATURDAY, "domingo", DayOfWeek.SUNDAY);
    private static final Map<DayOfWeek, String> SIGLAS = Map.of(
            DayOfWeek.MONDAY, "SEG", DayOfWeek.TUESDAY, "TER", DayOfWeek.WEDNESDAY, "QUA", DayOfWeek.THURSDAY, "QUI",
            DayOfWeek.FRIDAY, "SEX", DayOfWeek.SATURDAY, "SAB", DayOfWeek.SUNDAY, "DOM");
    private static final List<DayOfWeek> ORDEM = List.of(DayOfWeek.SUNDAY, DayOfWeek.MONDAY, DayOfWeek.TUESDAY,
            DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY);
    private static final Map<String, Integer> NUMEROS = Map.ofEntries(
            Map.entry("uma", 1), Map.entry("um", 1), Map.entry("duas", 2), Map.entry("dois", 2), Map.entry("tres", 3),
            Map.entry("quatro", 4), Map.entry("cinco", 5), Map.entry("seis", 6), Map.entry("sete", 7), Map.entry("oito", 8),
            Map.entry("nove", 9), Map.entry("dez", 10), Map.entry("onze", 11), Map.entry("doze", 12));
    private static final String NUM = "\\d{1,2}|uma|um|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze";
    private static final Map<String, Integer> MESES = Map.ofEntries(
            Map.entry("janeiro", 1), Map.entry("fevereiro", 2), Map.entry("marco", 3), Map.entry("abril", 4),
            Map.entry("maio", 5), Map.entry("junho", 6), Map.entry("julho", 7), Map.entry("agosto", 8),
            Map.entry("setembro", 9), Map.entry("outubro", 10), Map.entry("novembro", 11), Map.entry("dezembro", 12));

    private static Pattern p(String regex) {
        return Pattern.compile(regex);
    }

    // ---- intenções ----
    private static final Pattern SAUDACAO = p("^(?:oi|ola|e ai|eai|bom dia|boa tarde|boa noite|hey|opa|salve)\\b");
    private static final Pattern AJUDA = p("\\b(?:ajuda|me ajuda|o que (?:voce )?(?:sabe |consegue )?fazer|o que voce faz|como (?:te |eu )?(?:uso|usar)|comandos)\\b");
    private static final Pattern LIVRE = p("\\b(?:tempo|horarios?|horas?|janelas?|espacos?) (?:livres?|vagos?|disponive(?:l|is))\\b|\\bestou livre\\b|\\btenho tempo\\b|\\blivre\\b");
    private static final Pattern ORGANIZAR = p("\\b(?:organiz|planej)\\w*");
    private static final Pattern CONCLUIR = p("\\b(?:conclui|concluir|terminei|finalizei|completei|ja fiz|fiz|acabei)\\b|\\bcomo (?:feit[ao]|conclu[ii]d[ao]|pront[ao])\\b|\\b(?:concluid[ao]|feit[ao])\\b");
    private static final Pattern CANCELAR = p("\\b(?:cancela|cancele|cancelar|desmarca|desmarque|desmarcar)\\b");
    private static final Pattern REAGENDAR = p("\\b(?:muda|mude|mudar|move|mova|mover|remarca|remarque|remarcar|adia|adie|adiar|passa|passe|passar|transfere|transfira|reagenda|reagende|reagendar|troca|troque)\\b");
    private static final Pattern CRIAR = p("\\b(?:marca|marque|marcar|agende|agendar|cria|crie|criar|adiciona|adicione|adicionar|coloca|coloque|colocar|anota|anote|anotar|inclui|inclua|incluir|bota|bote|botar|lembra|lembre|lembrar|registra|registre|nova tarefa|novo compromisso)\\b");
    private static final Pattern PERGUNTA = p("^(?:o que|oque|quais|qual|quando|como esta|como fica|mostra|mostre|lista|liste|ver |veja|me (?:diz|diga|mostra)|tenho algo|tem algo)|\\?|\\bminha agenda\\b|\\b(?:minhas|as) tarefas\\b|\\bmeus compromissos\\b|\\bprogramacao\\b");

    private static final Pattern CONTEXTO_AGENDA = p("\\b(?:tenho|tem|agenda|tarefas?|compromissos?|marcad[ao]s?|programad[ao]s?|hoje|amanha|semana|segunda|terca|quarta|quinta|sexta|sabado|domingo|dia|mes)\\b");

    // ---- recorrência, data, hora, duração ----
    private static final Pattern REC_TODO_DIA = p("\\b(?:todo dia|todos os dias|diariamente)\\b");
    private static final Pattern REC_UTEIS = p("\\b(?:(?:todos os |nos )?dias uteis|de segunda a sexta(?:-feira)?)\\b");
    private static final Pattern REC_FDS = p("\\b(?:todo|todos os|nos|aos) fins? de semana\\b");
    /** "de segunda a sexta", "de terça até quinta": um intervalo de dias da semana */
    private static final Pattern REC_INTERVALO = p("\\b(?:de|da|do)\\s+(" + DIA + ")\\s+(?:a|ate)\\s+(?:a\\s+|o\\s+)?(" + DIA + ")\\b");
    private static final Pattern REC_DIAS = p("\\b(?:tod[ao]s?|cada)\\s+(?:as?\\s+|os?\\s+)?((?:" + DIA + ")(?:\\s*(?:,|e)\\s*(?:as?\\s+|os?\\s+)?(?:" + DIA + "))*)");
    private static final Pattern DIA_NOME = p("(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)");

    private static final Pattern DEPOIS_AMANHA = p("\\b(?:para |pra )?depois de amanha\\b");
    private static final Pattern AMANHA = p("\\b(?:para |pra )?amanha\\b");
    private static final Pattern HOJE = p("\\b(?:para |pra )?hoje\\b");
    private static final Pattern DIA_SEMANA = p("\\b(?:(?:na|no|nesta|neste|nessa|nesse|esta|este|essa|esse|para|pra|ate)\\s+)?(?:(?:a|o)\\s+)?(proxim[ao]\\s+)?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira| feira)?(?:\\s+que vem)?\\b");
    private static final Pattern DIA_MES = p("\\b(?:(?:no|para o|pro)\\s+)?dia (\\d{1,2})(?: de (janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro))?\\b");
    private static final Pattern DATA_BARRA = p("\\b(?:(?:em|no dia|dia|para)\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?\\b");
    private static final Pattern EM_DIAS = p("\\b(?:daqui a|em) (\\d+|" + NUM + ") dias?\\b");

    private static final Pattern EM_TEMPO = p("\\b(?:daqui a|daqui|em|dentro de)\\s+(\\d+|" + NUM + "|meia)\\s*(horas?|hrs?|minutos?|mins?)\\b(?:\\s+e\\s+(meia|\\d{1,2})(?:\\s*min(?:utos)?)?)?");

    private static final Pattern MEIO_DIA = p("\\b(?:(?:ao|as|a|pelo|para o|pro)\\s+)?meio[- ]dia(?: e meia)?\\b");
    private static final Pattern MEIA_NOITE = p("\\b(?:(?:a|as|para a)\\s+)?meia[- ]noite\\b");
    private static final Pattern HORA_MINUTO = p("\\b(?:(?:as|a|pelas|por volta das|para as|pras|ate as)\\s+)?(\\d{1,2})(?::|h)(\\d{2})\\b(?:\\s*(?:hs?|horas?)\\b)?");
    private static final Pattern HORA_PREP = p("\\b(?:as|pelas|por volta das|para as|pras|ate as|a)\\s+(" + NUM + ")(?:\\s*(?:h|hs|hrs?|horas?)\\b)?(?:\\s+e\\s+(meia|\\d{1,2})(?:\\s*min(?:utos)?)?)?\\b");
    private static final Pattern HORA_SOLTA = p("\\b(\\d{1,2})\\s*(?:h|hs|hrs?|horas)\\b(?:\\s+e\\s+(meia|\\d{1,2})(?:\\s*min(?:utos)?)?)?");
    private static final Pattern PERIODO_DIA = p("^\\s+(?:da|de|a|na)\\s+(manha|tarde|noite|madrugada)\\b");
    private static final Pattern PERIODO_SOLTO = p("\\b(?:de|pela|na|a|da)\\s+(manha|tarde|noite)\\b");

    private static final Pattern DUR_HORAS = p("\\b(?:por|durante|com duracao de|duracao de|de)\\s+(\\d+|" + NUM + "|meia)\\s*(?:h|hs|hora|horas)\\b(?:\\s+e\\s+(meia|\\d{1,2})(?:\\s*min(?:utos)?)?)?");
    private static final Pattern DUR_MIN = p("\\b(?:por|durante|com duracao de|duracao de|de)\\s+(\\d{1,3})\\s*(?:min|mins|minutos?)\\b");
    private static final Pattern DUR_MEIA = p("\\b(?:por|durante|de)\\s+meia hora\\b");

    private static final Pattern PERIODO_PROX_SEMANA = p("\\b(?:semana que vem|proxima semana)\\b");
    private static final Pattern PERIODO_SEMANA = p("\\bsemana\\b");
    private static final Pattern PERIODO_MES = p("\\b(?:mes|proximos 30 dias)\\b");

    // ---- limpeza do título ----
    private static final Pattern PREFIXO = p("^(?:handy\\W*\\s*)?(?:(?:por favor|pfv|pf)\\W*\\s*)?(?:(?:voce )?(?:pode|poderia|consegue)\\s+)?(?:me\\s+)?"
            + "(?:marca|marque|marcar|agenda|agende|agendar|cria|crie|criar|adiciona|adicione|adicionar|coloca|coloque|colocar|anota|anote|anotar|inclui|inclua|incluir|bota|bote|botar|lembra|lembre|lembrar|registra|registre|"
            + "conclui|concluir|terminei|finalizei|completei|ja fiz|fiz|acabei|cancela|cancele|cancelar|desmarca|desmarque|desmarcar|muda|mude|mudar|move|mova|mover|remarca|remarque|remarcar|adia|adie|adiar|passa|passe|passar|transfere|transfira|reagenda|reagende|reagendar|troca|troque|"
            + "tenho que|preciso|vou|tenho)\\b(?:-me)?\\s*(?:(?:de|que)\\s+)?(?:(?:na|minha|a|o|uma|um|meu)\\s+)?(?:agenda\\s+)?(?:(?:uma|um)\\s+)?(?:(?:nova|novo)\\s+)?(?:(?:tarefa|compromisso|evento|lembrete|atividade)\\s*)?(?:(?:de|para|pra|:)\\s+)?");
    private static final Pattern RESTOS = p("\\b(?:por favor|pfv|como (?:feit[ao]|conclu[ii]d[ao]|pront[ao])|concluid[ao]|feit[ao])\\b");
    private static final String LIGACOES = "de|da|do|para|pra|pro|na|no|em|as|a|o|os|e|com|que|minha|meu|tarefa|compromisso";
    private static final Pattern CONECTIVOS_INICIO = p("^(?:\\b(?:" + LIGACOES + ")\\b|\\s|,|\\.|:)+");
    private static final Pattern CONECTIVOS_FIM = p("(?:\\b(?:" + LIGACOES + ")\\b|\\s|,|\\.|!|\\?)+$");

    private InterpretadorComando() {
    }

    public static Comando interpretar(String original, LocalDateTime agora) {
        String texto = original == null ? "" : original.strip();
        String n = normalizar(texto);
        boolean[] usado = new boolean[n.length()];
        LocalDate hoje = agora.toLocalDate();

        // Período consultado (vale para perguntas)
        LocalDate[] periodo = periodo(n, hoje);

        // Recorrência antes da data: "toda segunda" não é "esta segunda"
        Set<DayOfWeek> rec = new LinkedHashSet<>();
        Matcher m;
        // Um intervalo explícito ("de segunda a sexta") vale mais que "todo dia" na mesma frase:
        // em "todo dia às 17h de segunda a sexta", o "todo dia" só reforça o intervalo
        if ((m = REC_INTERVALO.matcher(n)).find()) {
            rec.addAll(intervalo(m.group(1), m.group(2)));
            marcar(usado, m);
            Matcher redundante = REC_TODO_DIA.matcher(n);
            if (redundante.find()) marcar(usado, redundante);
        } else if ((m = REC_TODO_DIA.matcher(n)).find()) {
            rec.addAll(List.of(DayOfWeek.values()));
            marcar(usado, m);
        } else if ((m = REC_UTEIS.matcher(n)).find()) {
            rec.addAll(List.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY));
            marcar(usado, m);
        } else if ((m = REC_FDS.matcher(n)).find()) {
            rec.addAll(List.of(DayOfWeek.SATURDAY, DayOfWeek.SUNDAY));
            marcar(usado, m);
        } else if ((m = REC_DIAS.matcher(n)).find()) {
            Matcher d = DIA_NOME.matcher(m.group(1));
            while (d.find()) rec.add(DIAS.get(d.group()));
            marcar(usado, m);
        }

        // Tempo relativo ("em 5 horas", "daqui a 30 minutos"): vem antes da duração, porque "dentro de 2 horas" não é duração
        LocalDate data;
        LocalTime hora;
        Integer duracao;
        Matcher relativo = livre(EM_TEMPO, n, usado);
        if (relativo != null) {
            marcar(usado, relativo);
            LocalDateTime alvoRelativo = agora.plusMinutes(minutosRelativos(relativo));
            data = alvoRelativo.toLocalDate();
            hora = alvoRelativo.toLocalTime().withSecond(0).withNano(0);
            duracao = duracao(n, usado);
        } else {
            // A duração vem antes da hora: em "por 2 horas" o "2 horas" não é um horário
            duracao = duracao(n, usado);
            data = data(n, usado, agora);
            hora = hora(n, usado);
        }

        Tipo tipo = tipo(n, data != null || hora != null || !rec.isEmpty());
        String recorrencia = rec.isEmpty() ? null : ORDEM.stream().filter(rec::contains).map(SIGLAS::get).reduce((a, b) -> a + "," + b).orElse(null);
        if (data == null && !rec.isEmpty()) {
            // primeira ocorrência: o próximo dia da recorrência a partir de hoje
            data = hoje;
            while (!rec.contains(data.getDayOfWeek())) data = data.plusDays(1);
        }
        String alvo = switch (tipo) {
            case CRIAR, CONCLUIR, CANCELAR, REAGENDAR -> titulo(texto, n, usado);
            default -> null;
        };
        return new Comando(tipo, alvo, data, hora, duracao, recorrencia, periodo[0], periodo[1]);
    }

    /** Minutos de "em 5 horas", "daqui a 30 minutos", "daqui a meia hora", "em 1 hora e meia". */
    private static long minutosRelativos(Matcher m) {
        boolean horas = m.group(2).startsWith("h");
        long base = m.group(1).equals("meia") ? 30 : (long) numero(m.group(1)) * (horas ? 60 : 1);
        long extra = 0;
        if (m.group(3) != null) extra = m.group(3).equals("meia") ? 30 : Long.parseLong(m.group(3));
        return base + extra;
    }

    /** Os dias de "inicio" até "fim", na ordem da semana (de segunda a domingo, dando a volta se precisar). */
    private static List<DayOfWeek> intervalo(String inicio, String fim) {
        DayOfWeek a = diaDe(inicio), b = diaDe(fim);
        List<DayOfWeek> dias = new ArrayList<>();
        for (DayOfWeek d = a; ; d = d.plus(1)) {
            dias.add(d);
            if (d == b) break;
        }
        return dias;
    }

    private static DayOfWeek diaDe(String trecho) {
        Matcher d = DIA_NOME.matcher(trecho);
        d.find();
        return DIAS.get(d.group());
    }

    // ---- normalização ----

    /** Minúsculas e sem acento, com o mesmo tamanho do texto original (um caractere vira um caractere). */
    static String normalizar(String s) {
        StringBuilder b = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = Character.toLowerCase(s.charAt(i));
            String d = Normalizer.normalize(String.valueOf(c), Normalizer.Form.NFD);
            b.append(d.isEmpty() ? c : d.charAt(0));
        }
        return b.toString();
    }

    private static void marcar(boolean[] usado, Matcher m) {
        for (int i = m.start(); i < m.end(); i++) usado[i] = true;
    }

    private static Matcher livre(Pattern padrao, String n, boolean[] usado) {
        Matcher m = padrao.matcher(n);
        while (m.find()) {
            boolean ocupado = false;
            for (int i = m.start(); i < m.end(); i++) ocupado |= usado[i];
            if (!ocupado) return m;
        }
        return null;
    }

    // ---- intenção ----

    private static Tipo tipo(String n, boolean temQuando) {
        if (AJUDA.matcher(n).find()) return Tipo.AJUDA;
        if (CANCELAR.matcher(n).find()) return Tipo.CANCELAR;
        if (CONCLUIR.matcher(n).find() && !n.startsWith("o que")) return Tipo.CONCLUIR;
        if (REAGENDAR.matcher(n).find() && temQuando) return Tipo.REAGENDAR;
        if (ORGANIZAR.matcher(n).find()) return Tipo.ORGANIZAR;
        // Só é consulta à agenda se a pergunta falar de agenda: "qual a capital da França?" não é
        boolean pergunta = PERGUNTA.matcher(n).find() && CONTEXTO_AGENDA.matcher(n).find();
        if (LIVRE.matcher(n).find() && (pergunta || !CRIAR.matcher(n).find())) return Tipo.LIVRE;
        if (CRIAR.matcher(n).find() && !n.startsWith("o que")) return Tipo.CRIAR;
        if (pergunta) return Tipo.LISTAR;
        if (temQuando) return Tipo.CRIAR; // "dentista sexta às 15h"
        if (SAUDACAO.matcher(n).find()) return Tipo.SAUDACAO;
        return Tipo.DESCONHECIDO;
    }

    // ---- período ----

    private static LocalDate[] periodo(String n, LocalDate hoje) {
        LocalDate segunda = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        if (PERIODO_PROX_SEMANA.matcher(n).find()) return new LocalDate[]{segunda.plusWeeks(1), segunda.plusWeeks(1).plusDays(6)};
        if (DEPOIS_AMANHA.matcher(n).find()) return new LocalDate[]{hoje.plusDays(2), hoje.plusDays(2)};
        if (AMANHA.matcher(n).find()) return new LocalDate[]{hoje.plusDays(1), hoje.plusDays(1)};
        Matcher d = DIA_SEMANA.matcher(n);
        if (d.find()) {
            LocalDate dia = proximo(hoje, DIAS.get(d.group(2)), d.group(1) != null);
            return new LocalDate[]{dia, dia};
        }
        if (PERIODO_MES.matcher(n).find()) return new LocalDate[]{hoje, hoje.plusDays(29)};
        if (PERIODO_SEMANA.matcher(n).find()) return new LocalDate[]{hoje, segunda.plusDays(6)};
        return new LocalDate[]{hoje, hoje};
    }

    private static LocalDate proximo(LocalDate hoje, DayOfWeek dia, boolean proximaSemana) {
        LocalDate d = hoje.with(TemporalAdjusters.nextOrSame(dia));
        if (proximaSemana && !d.isAfter(hoje.plusDays(1))) d = d.plusWeeks(1);
        return d;
    }

    // ---- data ----

    private static LocalDate data(String n, boolean[] usado, LocalDateTime agora) {
        LocalDate hoje = agora.toLocalDate();
        Matcher m;
        if ((m = livre(DEPOIS_AMANHA, n, usado)) != null) {
            marcar(usado, m);
            return hoje.plusDays(2);
        }
        if ((m = livre(AMANHA, n, usado)) != null) {
            marcar(usado, m);
            return hoje.plusDays(1);
        }
        if ((m = livre(HOJE, n, usado)) != null) {
            marcar(usado, m);
            return hoje;
        }
        if ((m = livre(EM_DIAS, n, usado)) != null) {
            marcar(usado, m);
            return hoje.plusDays(numero(m.group(1)));
        }
        if ((m = livre(DATA_BARRA, n, usado)) != null) {
            int dia = Integer.parseInt(m.group(1)), mes = Integer.parseInt(m.group(2));
            if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12) {
                marcar(usado, m);
                int ano = m.group(3) == null ? hoje.getYear() : Integer.parseInt(m.group(3));
                if (ano < 100) ano += 2000;
                LocalDate d = dataSegura(ano, mes, dia);
                if (m.group(3) == null && d.isBefore(hoje)) d = dataSegura(ano + 1, mes, dia);
                return d;
            }
        }
        if ((m = livre(DIA_MES, n, usado)) != null) {
            int dia = Integer.parseInt(m.group(1));
            if (dia >= 1 && dia <= 31) {
                marcar(usado, m);
                int mes = m.group(2) != null ? MESES.get(m.group(2)) : hoje.getMonthValue();
                LocalDate d = dataSegura(hoje.getYear(), mes, dia);
                if (d.isBefore(hoje)) d = m.group(2) != null ? dataSegura(hoje.getYear() + 1, mes, dia) : dataSegura(hoje.plusMonths(1).getYear(), hoje.plusMonths(1).getMonthValue(), dia);
                return d;
            }
        }
        if ((m = livre(DIA_SEMANA, n, usado)) != null) {
            marcar(usado, m);
            return proximo(hoje, DIAS.get(m.group(2)), m.group(1) != null);
        }
        return null;
    }

    private static LocalDate dataSegura(int ano, int mes, int dia) {
        LocalDate base = LocalDate.of(ano, mes, 1);
        return base.withDayOfMonth(Math.min(dia, base.lengthOfMonth()));
    }

    // ---- hora ----

    private static LocalTime hora(String n, boolean[] usado) {
        Matcher m;
        if ((m = livre(MEIO_DIA, n, usado)) != null) {
            marcar(usado, m);
            return LocalTime.of(12, m.group().endsWith("meia") ? 30 : 0);
        }
        if ((m = livre(MEIA_NOITE, n, usado)) != null) {
            marcar(usado, m);
            return LocalTime.MIDNIGHT;
        }
        Integer h = null, min = 0;
        int fim = -1;
        if ((m = livre(HORA_MINUTO, n, usado)) != null) {
            h = Integer.parseInt(m.group(1));
            min = Integer.parseInt(m.group(2));
        } else if ((m = livre(HORA_PREP, n, usado)) != null) {
            h = numero(m.group(1));
            min = minutos(m.group(2));
        } else if ((m = livre(HORA_SOLTA, n, usado)) != null) {
            h = Integer.parseInt(m.group(1));
            min = minutos(m.group(2));
        }
        if (h != null) {
            marcar(usado, m);
            fim = m.end();
            Matcher per = PERIODO_DIA.matcher(n.substring(fim));
            String periodo = null;
            if (per.find()) {
                periodo = per.group(1);
                for (int i = fim; i < fim + per.end(); i++) usado[i] = true;
            }
            h = ajustarPeriodo(h, periodo);
            if (h > 23 || min > 59) return null;
            return LocalTime.of(h, min);
        }
        // Só o período: "amanhã de manhã"
        if ((m = livre(PERIODO_SOLTO, n, usado)) != null) {
            marcar(usado, m);
            return switch (m.group(1)) {
                case "manha" -> LocalTime.of(9, 0);
                case "tarde" -> LocalTime.of(15, 0);
                default -> LocalTime.of(20, 0);
            };
        }
        return null;
    }

    private static int ajustarPeriodo(int h, String periodo) {
        if (periodo == null) return h >= 1 && h <= 6 ? h + 12 : h; // "às 3" numa agenda quase sempre é à tarde
        return switch (periodo) {
            case "tarde" -> h < 12 ? h + 12 : h;
            case "noite" -> h == 12 ? 0 : (h < 12 && h >= 5 ? h + 12 : h);
            case "madrugada" -> h == 12 ? 0 : h;
            default -> h == 12 ? 0 : h; // manhã
        };
    }

    private static int minutos(String g) {
        if (g == null) return 0;
        return g.equals("meia") ? 30 : Integer.parseInt(g);
    }

    private static int numero(String g) {
        Integer v = NUMEROS.get(g);
        return v != null ? v : Integer.parseInt(g);
    }

    // ---- duração ----

    private static Integer duracao(String n, boolean[] usado) {
        Matcher m;
        if ((m = livre(DUR_MEIA, n, usado)) != null) {
            marcar(usado, m);
            return 30;
        }
        if ((m = livre(DUR_HORAS, n, usado)) != null) {
            marcar(usado, m);
            int horas = m.group(1).equals("meia") ? 0 : numero(m.group(1));
            int extra = m.group(1).equals("meia") ? 30 : minutos(m.group(2));
            return Math.min(1440, Math.max(1, horas * 60 + extra));
        }
        if ((m = livre(DUR_MIN, n, usado)) != null) {
            marcar(usado, m);
            return Math.min(1440, Math.max(1, Integer.parseInt(m.group(1))));
        }
        return null;
    }

    // ---- título ----

    private static String titulo(String original, String n, boolean[] usado) {
        // Tira o comando do começo ("marca", "concluí a", "muda o"...)
        Matcher pre = PREFIXO.matcher(n);
        if (pre.find()) for (int i = 0; i < pre.end(); i++) usado[i] = true;
        Matcher resto = RESTOS.matcher(n);
        while (resto.find()) for (int i = resto.start(); i < resto.end(); i++) usado[i] = true;

        StringBuilder b = new StringBuilder();
        StringBuilder bn = new StringBuilder();
        for (int i = 0; i < original.length(); i++) {
            char c = usado[i] ? ' ' : original.charAt(i);
            b.append(c);
            bn.append(usado[i] ? ' ' : n.charAt(i));
        }
        String t = b.toString().replaceAll("\\s+", " ").strip();
        String tn = bn.toString().replaceAll("\\s+", " ").strip();
        // Conectivos soltos nas pontas ("de", "para", "na"...), usando a versão normalizada como guia
        Matcher ci = CONECTIVOS_INICIO.matcher(tn);
        int ini = ci.find() ? ci.end() : 0;
        Matcher cf = CONECTIVOS_FIM.matcher(tn);
        int fim = tn.length();
        if (cf.find(ini)) fim = cf.start();
        t = ini >= fim ? "" : t.substring(ini, fim).strip();
        if (t.isEmpty()) return null;
        if (t.length() > 150) t = t.substring(0, 150).strip();
        return t.substring(0, 1).toUpperCase(Locale.ROOT) + t.substring(1);
    }

    /** Palavras com 3+ letras, normalizadas: usadas para achar a tarefa citada pelo nome. */
    public static List<String> palavras(String s) {
        List<String> r = new ArrayList<>();
        for (String w : normalizar(s).split("[^a-z0-9]+")) if (w.length() >= 3) r.add(w);
        return r;
    }
}
