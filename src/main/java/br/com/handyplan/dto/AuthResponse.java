package br.com.handyplan.dto;

public record AuthResponse(String token, UsuarioResponse usuario) {
}
