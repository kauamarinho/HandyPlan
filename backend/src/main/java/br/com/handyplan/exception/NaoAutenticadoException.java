package br.com.handyplan.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

public class NaoAutenticadoException extends ApiException {
    public NaoAutenticadoException(String mensagem) {
        super(HttpStatus.UNAUTHORIZED, mensagem);
    }

    public NaoAutenticadoException(String mensagem, Map<String, String> campos) {
        super(HttpStatus.UNAUTHORIZED, mensagem, campos);
    }
}
