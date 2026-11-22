package br.com.handyplan.integration.email;

import br.com.handyplan.service.integracoes.MensagensHandy;
import jakarta.mail.MessagingException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Envia e-mails em HTML com o Handy anexado como imagem embutida (cid:handy).
 * O SMTP vem das variáveis SPRING_MAIL_HOST, SPRING_MAIL_PORT, SPRING_MAIL_USERNAME e SPRING_MAIL_PASSWORD;
 * sem elas o Spring não cria o JavaMailSender e o plugin aparece como "falta configurar".
 */
@Component
public class EnviadorEmail {

    private final ObjectProvider<JavaMailSender> enviador;
    private final String remetente;
    private final String host;

    public EnviadorEmail(ObjectProvider<JavaMailSender> enviador,
                         @Value("${handyplan.integracoes.email.remetente:}") String remetente,
                         @Value("${spring.mail.username:}") String usuarioSmtp,
                         @Value("${spring.mail.host:}") String host) {
        this.enviador = enviador;
        // O Docker repassa MAIL_REMETENTE vazio: o Spring não usa o valor padrão de uma variável vazia, então o fallback é aqui
        this.remetente = remetente.isBlank() ? usuarioSmtp : remetente;
        this.host = host;
    }

    /** Host vazio também conta como não configurado (o Docker repassa a variável mesmo sem valor). */
    public boolean disponivel() {
        return !host.isBlank() && !remetente.isBlank() && enviador.getIfAvailable() != null;
    }

    /** @throws IllegalStateException se o SMTP não estiver configurado ou recusar o envio */
    public void enviar(String para, String assunto, String html) {
        JavaMailSender mail = enviador.getIfAvailable();
        if (!disponivel() || mail == null) throw new IllegalStateException("O envio de e-mail não está configurado no servidor");
        try {
            var mensagem = mail.createMimeMessage();
            var m = new MimeMessageHelper(mensagem, true, StandardCharsets.UTF_8.name());
            m.setFrom(remetente, "Handy");
            m.setTo(para);
            m.setSubject(assunto);
            m.setText(html, true);
            m.addInline(MensagensHandy.CID_HANDY, new ClassPathResource("email/handy.png"), "image/png");
            mail.send(mensagem);
        } catch (MessagingException | MailException | java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException("O servidor de e-mail recusou o envio", e);
        }
    }
}
