package br.com.handyplan.dto;

/**
 * {@code agendaAlterada} avisa o front para recarregar as tarefas; {@code tarefaCriadaId} (quando o Handy criou uma
 * tarefa) deixa o app oferecer "Desfazer".
 */
public record RespostaAgenteResponse(MensagemAgenteResponse mensagem, boolean agendaAlterada, Long tarefaCriadaId) {
}
