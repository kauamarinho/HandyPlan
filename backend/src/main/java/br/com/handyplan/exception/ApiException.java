package br.com.handyplan.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/** Erro de negócio com status HTTP associado. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final Map<String, String> campos;

    public ApiException(HttpStatus status, String mensagem) {
        this(status, mensagem, Map.of());
    }

    public ApiException(HttpStatus status, String mensagem, Map<String, String> campos) {
        super(mensagem);
        this.status = status;
        this.campos = campos;
    }

    public Map<String, String> getCampos() {
        return campos;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
