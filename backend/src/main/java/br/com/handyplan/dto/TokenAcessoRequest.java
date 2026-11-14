package br.com.handyplan.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TokenAcessoRequest(@NotBlank(message = "Dê um nome ao token") @Size(max = 60, message = "Máximo de 60 caracteres") String nome) {
}
