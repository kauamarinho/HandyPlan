package br.com.handyplan.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Ativar ou desativar um plugin; {@code destino} é o e-mail que recebe (só no plugin de e-mail). */
public record IntegracaoRequest(
        @NotNull Boolean ativo,
        @Email(message = "E-mail inválido") @Size(max = 200) String destino) {
}
