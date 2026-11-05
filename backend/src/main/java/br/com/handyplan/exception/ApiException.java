package br.com.handyplan.exception;

import org.springframework.http.HttpStatus;

/** Erro de negócio com status HTTP associado. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
