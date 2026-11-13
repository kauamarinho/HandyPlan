package br.com.handyplan.security;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Cifra o campo ao gravar e decifra ao ler (ver {@link CifraDeSegredos}). */
@Converter
public class CifraConverter implements AttributeConverter<String, String> {

    @Override
    public String convertToDatabaseColumn(String claro) {
        return CifraDeSegredos.cifrar(claro);
    }

    @Override
    public String convertToEntityAttribute(String guardado) {
        return CifraDeSegredos.decifrar(guardado);
    }
}
