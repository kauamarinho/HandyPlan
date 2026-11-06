package br.com.handyplan.dto;

/** {@code chave} só vem quando um visitante novo é criado: o navegador a guarda para voltar à mesma conta. */
public record VisitanteResponse(UsuarioResponse usuario, String chave) {
}
