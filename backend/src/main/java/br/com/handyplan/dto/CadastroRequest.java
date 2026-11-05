package br.com.handyplan.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CadastroRequest(
        @NotBlank(message = "Informe seu nome") @Size(max = 120, message = "Máximo de 120 caracteres") String nome,
        @NotBlank(message = "Informe o e-mail") @Email(message = "E-mail inválido") @Size(max = 180) String email,
        @NotBlank(message = "Informe a senha") @Size(min = 8, max = 72, message = "A senha deve ter de 8 a 72 caracteres") String senha) {
}
