package br.com.handyplan.dto;

/** Credenciais de um visitante guardadas no navegador; ausentes = criar um visitante novo. */
public record VisitanteRequest(String email, String chave) {
}
