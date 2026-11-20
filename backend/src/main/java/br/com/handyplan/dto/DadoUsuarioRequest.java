package br.com.handyplan.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DadoUsuarioRequest(
        @NotNull(message = "Informe o valor")
        @Size(max = DadoUsuarioRequest.MAXIMO_CARACTERES_POR_CHAVE, message = "Valor grande demais para uma chave") String valor) {

    public static final int MAXIMO_CARACTERES_POR_CHAVE = 5_000_000;
}
