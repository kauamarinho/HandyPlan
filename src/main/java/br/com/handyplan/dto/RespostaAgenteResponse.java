package br.com.handyplan.dto;

/** {@code agendaAlterada} avisa o front para recarregar as tarefas. */
public record RespostaAgenteResponse(MensagemAgenteResponse mensagem, boolean agendaAlterada) {
}
