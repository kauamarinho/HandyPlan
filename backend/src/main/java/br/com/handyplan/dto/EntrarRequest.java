package br.com.handyplan.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Os limites seguem o cadastro: nenhuma conta tem e-mail acima de 180 nem senha acima de 72 caracteres. */
public record EntrarRequest(
        @NotBlank(message = "Informe o e-mail") @Size(max = 180) String email,
        @NotBlank(message = "Informe a senha") @Size(max = 72) String senha) {
}
