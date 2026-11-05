package br.com.handyplan.dto;

import jakarta.validation.constraints.NotBlank;

public record InscricaoPushRequest(@NotBlank String endpoint, @NotBlank String p256dh, @NotBlank String auth) {
}
