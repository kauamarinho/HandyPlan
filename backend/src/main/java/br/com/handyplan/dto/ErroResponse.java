package br.com.handyplan.dto;

import java.util.Map;

/** Formato padrão de erro da API. */
public record ErroResponse(int status, String mensagem, Map<String, String> campos) {
}
