package br.com.handyplan.dto;

import br.com.handyplan.domain.Usuario;

public record UsuarioResponse(Long id, String nome, String email, String fusoHorario, boolean visitante) {
    public static UsuarioResponse de(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNome(), u.getEmail(), u.getFusoHorario(), u.isVisitante());
    }
}
