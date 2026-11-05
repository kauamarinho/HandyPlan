package br.com.handyplan.dto;

import jakarta.validation.constraints.NotBlank;

public record EntrarRequest(
        @NotBlank(message = "Informe o e-mail") String email,
        @NotBlank(message = "Informe a senha") String senha) {
}
