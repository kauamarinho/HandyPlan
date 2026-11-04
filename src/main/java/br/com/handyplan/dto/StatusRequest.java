package br.com.handyplan.dto;

import br.com.handyplan.domain.StatusTarefa;
import jakarta.validation.constraints.NotNull;

public record StatusRequest(@NotNull StatusTarefa status) {
}
