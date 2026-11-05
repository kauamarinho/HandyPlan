package br.com.handyplan.dto;

import br.com.handyplan.domain.Local;

public record LocalResponse(Long id, String apelido, String endereco, Double latitude, Double longitude) {
    public static LocalResponse de(Local l) {
        return l == null ? null
                : new LocalResponse(l.getId(), l.getApelido(), l.getEndereco(), l.getLatitude(), l.getLongitude());
    }
}
