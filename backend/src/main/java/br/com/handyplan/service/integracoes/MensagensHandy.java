package br.com.handyplan.service.integracoes;

import br.com.handyplan.dto.TarefaResponse;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * O visual das mensagens do Handy fora do app: o e-mail (cabeçalho azul com o mascote) e o texto do Telegram.
 * Tudo o que vem do usuário (títulos, nome) é escapado: uma tarefa chamada "&lt;script&gt;" não vira código.
 */
public final class MensagensHandy {

    /** Content-ID da imagem do Handy anexada ao e-mail (cid:handy). */
    public static final String CID_HANDY = "handy";

    static final String AZUL = "#2563eb";
    private static final Locale PT = Locale.of("pt", "BR");
    private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM", PT);
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private MensagensHandy() {
    }

    public static String escapar(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }

    private static String primeiroNome(String nome) {
        String n = nome == null ? "" : nome.trim();
        return n.isEmpty() || n.equals("Visitante") ? "" : " " + n.split("\\s+")[0];
    }

    // ---------- E-mail ----------

    public static String assuntoResumo(LocalDate dia) {
        return "Seu dia no Handy: " + DIA.format(dia);
    }

    /** E-mail do resumo do dia: as tarefas que ainda não foram canceladas, na ordem da agenda. */
    public static String emailResumo(String nome, LocalDate dia, List<TarefaResponse> tarefas) {
        StringBuilder corpo = new StringBuilder();
        corpo.append(titulo("Bom dia" + escapar(primeiroNome(nome)) + "!"));
        corpo.append(paragrafo(tarefas.isEmpty()
                ? "Nada marcado para " + escapar(DIA.format(dia)) + ". Aproveite o dia livre."
                : "Este é o seu dia, " + escapar(DIA.format(dia)) + ":"));
        if (!tarefas.isEmpty()) {
            corpo.append("<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"margin-top:8px;border-collapse:collapse\">");
            for (TarefaResponse t : tarefas) {
                corpo.append("<tr><td style=\"padding:10px 0;border-top:1px solid #e2e8f0;width:64px;vertical-align:top;font:600 14px/20px Helvetica,Arial,sans-serif;color:")
                        .append(AZUL).append("\">").append(HORA.format(t.inicio())).append("</td>")
                        .append("<td style=\"padding:10px 0;border-top:1px solid #e2e8f0;font:15px/20px Helvetica,Arial,sans-serif;color:#0f172a\">")
                        .append(escapar(t.titulo()))
                        .append("<div style=\"font:12px/18px Helvetica,Arial,sans-serif;color:#64748b\">")
                        .append(t.duracaoMin()).append(" min").append("</div></td></tr>");
            }
            corpo.append("</table>");
        }
        return moldura(corpo.toString());
    }

    /** E-mail de teste: confirma que o plugin está chegando na caixa de entrada certa. */
    public static String emailTeste(String nome) {
        return moldura(titulo("Tudo certo" + escapar(primeiroNome(nome)) + "!")
                + paragrafo("Este é um e-mail de teste do Handy. A partir de agora o resumo do seu dia chega aqui toda manhã, às 7h."));
    }

    private static String titulo(String html) {
        return "<h1 style=\"margin:0 0 6px;font:400 26px/32px Georgia,'Times New Roman',serif;color:#0f172a\">" + html + "</h1>";
    }

    private static String paragrafo(String html) {
        return "<p style=\"margin:0 0 4px;font:15px/22px Helvetica,Arial,sans-serif;color:#475569\">" + html + "</p>";
    }

    /** Fundo azul-claro, cabeçalho azul com o Handy e o nome em serifa, cartão branco e um rodapé discreto. */
    private static String moldura(String corpo) {
        return "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"></head>"
                + "<body style=\"margin:0;padding:0;background:#eef3ff\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background:#eef3ff\"><tr><td align=\"center\" style=\"padding:32px 16px\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:520px;border-collapse:separate\">"
                + "<tr><td style=\"background:" + AZUL + ";border-radius:20px 20px 0 0;padding:22px 28px\">"
                + "<table role=\"presentation\" cellspacing=\"0\" cellpadding=\"0\"><tr>"
                + "<td style=\"padding-right:12px;vertical-align:middle\"><img src=\"cid:" + CID_HANDY + "\" width=\"40\" height=\"40\" alt=\"\" style=\"display:block\"></td>"
                + "<td style=\"vertical-align:middle;font:400 28px/32px Georgia,'Times New Roman',serif;color:#ffffff\">Handy</td>"
                + "</tr></table></td></tr>"
                + "<tr><td style=\"background:#ffffff;border-radius:0 0 20px 20px;padding:28px\">" + corpo + "</td></tr>"
                + "<tr><td align=\"center\" style=\"padding:18px 12px;font:12px/18px Helvetica,Arial,sans-serif;color:#64748b\">"
                + "Você recebe este e-mail porque ativou o plugin de e-mail no Handy. Para parar, desative em Plugins, ao lado do seu perfil."
                + "</td></tr></table></td></tr></table></body></html>";
    }

    // ---------- Telegram (parse_mode HTML) ----------

    /** Cabeçalho comum das mensagens do bot. */
    public static String telegram(String titulo, String corpoHtml) {
        return "✋ <b>Handy</b> · " + escapar(titulo) + "\n\n" + corpoHtml;
    }

    /** Começo de todo resumo: o bot manda essas mensagens com a capa azul do Handy em cima. */
    public static final String CABECALHO_RESUMO = "✋ <b>Handy</b> · resumo do dia";

    public static boolean ehResumo(String html) {
        return html.startsWith(CABECALHO_RESUMO);
    }

    /**
     * O dia em uma mensagem: a data em destaque, um horário por linha com a duração, quantas são e uma dica no fim.
     * Vai como legenda da capa, então fica bem abaixo de 1024 caracteres para dias normais.
     */
    public static String telegramResumo(LocalDate dia, List<TarefaResponse> tarefas) {
        String data = DIA.format(dia);
        StringBuilder s = new StringBuilder("📅 <b>").append(escapar(Character.toUpperCase(data.charAt(0)) + data.substring(1))).append("</b>\n\n");
        if (tarefas.isEmpty()) {
            s.append("Nada marcado para hoje. Aproveite o dia livre 🌤");
        } else {
            for (TarefaResponse t : tarefas) {
                s.append("⏰ <b>").append(HORA.format(t.inicio())).append("</b>  ").append(escapar(t.titulo()))
                        .append(" <i>· ").append(t.duracaoMin()).append(" min</i>\n");
            }
            s.append('\n').append(tarefas.size() == 1 ? "1 tarefa hoje." : tarefas.size() + " tarefas hoje.");
        }
        s.append("\n\n<i>Mande uma tarefa para eu anotar, como “dentista amanhã às 15h”.</i>");
        return CABECALHO_RESUMO + "\n\n" + s;
    }

    /** Resposta a uma tarefa anotada (ou mudada) pela conversa. */
    public static String telegramAnotado(String texto) {
        return telegram("anotado", "✅ " + escapar(texto));
    }
}
