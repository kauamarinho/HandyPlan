package br.com.handyplan.dto;

import br.com.handyplan.domain.MensagemAgente;
import br.com.handyplan.domain.PapelMensagem;

import java.time.OffsetDateTime;

public record MensagemAgenteResponse(Long id, PapelMensagem papel, String conteudo, OffsetDateTime criadoEm) {

    public static MensagemAgenteResponse de(MensagemAgente m) {
        return new MensagemAgenteResponse(m.getId(), m.getPapel(), m.getConteudo(), m.getCriadoEm());
    }
}
