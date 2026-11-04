package br.com.handyplan.exception;

import org.springframework.http.HttpStatus;

public class NaoImplementadoException extends ApiException {
    public NaoImplementadoException(String mensagem) {
        super(HttpStatus.NOT_IMPLEMENTED, mensagem);
    }
}
