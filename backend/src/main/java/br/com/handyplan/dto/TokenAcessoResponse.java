package br.com.handyplan.dto;

import br.com.handyplan.domain.TokenAcesso;

import java.time.OffsetDateTime;

/** {@code token} só vem preenchido na criação: depois disso ele não pode mais ser lido. */
public record TokenAcessoResponse(Long id, String nome, String prefixo, OffsetDateTime criadoEm, OffsetDateTime ultimoUso, String token) {

    public static TokenAcessoResponse de(TokenAcesso t) {
        return new TokenAcessoResponse(t.getId(), t.getNome(), t.getPrefixo(), t.getCriadoEm(), t.getUltimoUso(), null);
    }

    public static TokenAcessoResponse criado(TokenAcesso t, String token) {
        return new TokenAcessoResponse(t.getId(), t.getNome(), t.getPrefixo(), t.getCriadoEm(), t.getUltimoUso(), token);
    }
}
