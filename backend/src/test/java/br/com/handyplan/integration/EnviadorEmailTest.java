package br.com.handyplan.integration;

import br.com.handyplan.integration.email.EnviadorEmail;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EnviadorEmailTest {

    private static ObjectProvider<JavaMailSender> com(JavaMailSender sender) {
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        return provider;
    }

    @Test
    void semHostOuSemEnviadorFicaIndisponivel() {
        JavaMailSender sender = mock(JavaMailSender.class);
        assertFalse(new EnviadorEmail(com(sender), "", "conta@gmail.com", "").disponivel());
        assertFalse(new EnviadorEmail(com(null), "", "conta@gmail.com", "smtp.gmail.com").disponivel());
    }

    @Test
    void remetenteVazioUsaOUsuarioDoSmtp() {
        // MAIL_REMETENTE chega como texto vazio pelo docker-compose
        assertTrue(new EnviadorEmail(com(mock(JavaMailSender.class)), "", "conta@gmail.com", "smtp.gmail.com").disponivel());
    }

    @Test
    void semRemetenteNemUsuarioFicaIndisponivel() {
        assertFalse(new EnviadorEmail(com(mock(JavaMailSender.class)), " ", "", "smtp.gmail.com").disponivel());
    }

    @Test
    void enviaQuandoConfigurado() {
        JavaMailSender sender = mock(JavaMailSender.class);
        MimeMessage mensagem = new MimeMessage(Session.getInstance(new Properties()));
        when(sender.createMimeMessage()).thenReturn(mensagem);
        new EnviadorEmail(com(sender), "", "conta@gmail.com", "smtp.gmail.com").enviar("a@b.com", "Oi", "<p>oi</p>");
        verify(sender).send(any(MimeMessage.class));
    }

    @Test
    void enviarSemConfiguracaoFalhaComMensagemClara() {
        var e = assertThrows(IllegalStateException.class, () -> new EnviadorEmail(com(null), "", "", "").enviar("a@b.com", "Oi", "x"));
        assertTrue(e.getMessage().contains("não está configurado"));
    }
}
