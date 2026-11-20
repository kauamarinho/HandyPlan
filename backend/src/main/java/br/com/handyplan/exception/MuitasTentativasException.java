package br.com.handyplan.exception;

import org.springframework.http.HttpStatus;

public class MuitasTentativasException extends ApiException {
    private final long segundosAteLiberar;

    public MuitasTentativasException(String mensagem, long segundosAteLiberar) {
        super(HttpStatus.TOO_MANY_REQUESTS, mensagem);
        this.segundosAteLiberar = segundosAteLiberar;
    }

    public long getSegundosAteLiberar() {
        return segundosAteLiberar;
    }
}
