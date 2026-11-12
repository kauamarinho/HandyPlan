package br.com.handyplan.service;

/** Publicado ao criar uma tarefa (pelo app, pelo Handy ou pelo Telegram); os plugins reagem depois do commit. */
public record TarefaCriada(Long usuarioId, Long tarefaId) {
}
