package br.com.handyplan.dto;

import br.com.handyplan.domain.ModoTransporte;
import br.com.handyplan.domain.StatusTarefa;
import br.com.handyplan.domain.Tarefa;

import java.time.OffsetDateTime;
import java.time.ZoneId;

public record TarefaResponse(
        Long id,
        String titulo,
        String descricao,
        OffsetDateTime inicio,
        Integer duracaoMin,
        String recorrencia,
        LocalResponse localOrigem,
        LocalResponse localDestino,
        ModoTransporte modoTransporte,
        Integer folgaMin,
        StatusTarefa status,
        OffsetDateTime criadoEm) {

    /** {@code inicio} é o horário da ocorrência (igual ao da tarefa se não for recorrente). */
    public static TarefaResponse de(Tarefa t, OffsetDateTime inicio, ZoneId fuso) {
        return new TarefaResponse(t.getId(), t.getTitulo(), t.getDescricao(),
                inicio.atZoneSameInstant(fuso).toOffsetDateTime(), t.getDuracaoMin(), t.getRecorrencia(),
                LocalResponse.de(t.getLocalOrigem()), LocalResponse.de(t.getLocalDestino()),
                t.getModoTransporte(), t.getFolgaMin(), t.getStatus(),
                t.getCriadoEm().atZoneSameInstant(fuso).toOffsetDateTime());
    }
}
