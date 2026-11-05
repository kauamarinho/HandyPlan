package br.com.handyplan.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MensagemAgenteRequest(@NotBlank @Size(max = 4000) String conteudo) {
}
