package br.com.handyplan.dto;

import br.com.handyplan.domain.ModoTransporte;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;

public record TarefaRequest(
        @NotBlank @Size(max = 150) String titulo,
        @Size(max = 2000) String descricao,
        @NotNull OffsetDateTime inicio,
        @NotNull @Min(1) @Max(1440) Integer duracaoMin,
        @Pattern(regexp = "^(DOM|SEG|TER|QUA|QUI|SEX|SAB)(,(DOM|SEG|TER|QUA|QUI|SEX|SAB))*$",
                message = "use dias separados por vírgula, ex.: SEG,QUA,SEX") String recorrencia,
        Long localOrigemId,
        Long localDestinoId,
        ModoTransporte modoTransporte,
        @Min(0) @Max(720) Integer folgaMin) {
}
