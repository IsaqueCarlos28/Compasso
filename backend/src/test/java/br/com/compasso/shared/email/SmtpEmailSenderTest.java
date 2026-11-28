package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import java.net.ConnectException;
import java.net.SocketTimeoutException;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import jakarta.mail.AuthenticationFailedException;

class SmtpEmailSenderTest {

    private static final String REMETENTE = "contato@exemplo.test";

    @Test
    void deveConstruirMensagemCorretamente() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        sender.enviar(new EmailMessage("usuario@exemplo.test", "Assunto", "Corpo em texto puro"));

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());
        SimpleMailMessage mail = captor.getValue();
        assertThat(mail.getFrom()).isEqualTo(REMETENTE);
        assertThat(mail.getTo()).containsExactly("usuario@exemplo.test");
        assertThat(mail.getSubject()).isEqualTo("Assunto");
        assertThat(mail.getText()).isEqualTo("Corpo em texto puro");
    }

    @Test
    void deveMapearFalhaDeAutenticacao() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        doThrow(new MailAuthenticationException("535 Authentication credentials invalid"))
                .when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("autenticação")
                .satisfies(ex -> assertThat(ex.getMessage()).doesNotContain("535").doesNotContain("credentials"));
    }

    @Test
    void deveMapearFalhaDeAutenticacaoEncapsuladaEmMailSendException() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MailSendException ex = new MailSendException("Mail server connection failed",
                new AuthenticationFailedException("535 5.7.8 Username and Password not accepted"));
        doThrow(ex).when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("autenticação")
                .hasCauseInstanceOf(MailSendException.class)
                .satisfies(e -> assertThat(e.getMessage())
                        .doesNotContain("535")
                        .doesNotContain("Username")
                        .doesNotContain("Password"));
    }

    @Test
    void deveMapearTimeout() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MailSendException ex = new MailSendException("falha envio", new SocketTimeoutException("Read timed out"));
        doThrow(ex).when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("timeout ou indisponibilidade de rede")
                .hasCauseInstanceOf(MailSendException.class);
    }

    @Test
    void deveMapearFalhaDeConexao() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MailSendException ex = new MailSendException("falha envio", new ConnectException("Connection refused"));
        doThrow(ex).when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("timeout ou indisponibilidade de rede")
                .hasCauseInstanceOf(MailSendException.class);
    }

    @Test
    void deveMapearRejeicaoDoServidorSmtp() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MailSendException ex = new MailSendException("550 Relay not permitted");
        doThrow(ex).when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("rejeitada ou erro no servidor")
                .satisfies(e -> assertThat(e.getMessage()).doesNotContain("550").doesNotContain("Relay"));
    }

    @Test
    void deveMapearErroGenericoSemVazarDetalhes() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        doThrow(new org.springframework.mail.MailPreparationException("detalhe interno sensivel"))
                .when(mailSender).send(any(SimpleMailMessage.class));
        SmtpEmailSender sender = new SmtpEmailSender(mailSender, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("preparar mensagem")
                .satisfies(e -> assertThat(e.getMessage()).doesNotContain("detalhe interno sensivel"));
    }

    private EmailMessage mensagemPadrao() {
        return new EmailMessage("usuario@exemplo.test", "Assunto", "Corpo");
    }
}
