package br.com.compasso.shared.email;

import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

/**
 * Adaptador SMTP via JavaMailSender. Traduz a mensagem interna para envio SMTP;
 * não contém regras de negócio nem conhece módulos de conta.
 */
public class SmtpEmailSender implements EmailSender {

    private final JavaMailSender mailSender;
    private final String remetente;

    public SmtpEmailSender(JavaMailSender mailSender, String remetente) {
        this.mailSender = mailSender;
        this.remetente = remetente;
    }

    @Override
    public void enviar(EmailMessage mensagem) {
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(remetente);
        mail.setTo(mensagem.destinatario());
        mail.setSubject(mensagem.assunto());
        mail.setText(mensagem.corpo());

        try {
            mailSender.send(mail);
        } catch (MailAuthenticationException ex) {
            throw erroAutenticacao(ex);
        } catch (MailPreparationException ex) {
            throw new EmailSendException("Falha ao preparar mensagem para envio SMTP.", ex);
        } catch (MailSendException ex) {
            throw mapearErroEnvio(ex);
        } catch (MailException ex) {
            throw mapearErroGenerico(ex);
        } catch (RuntimeException ex) {
            throw new EmailSendException("Falha inesperada ao enviar e-mail pelo provedor SMTP.", ex);
        }
    }

    private EmailSendException mapearErroEnvio(MailSendException ex) {
        if (contemAutenticacao(ex)) {
            return erroAutenticacao(ex);
        }
        if (contemTimeout(ex)) {
            return erroComunicacao(ex);
        }
        if (contemConexao(ex)) {
            return erroComunicacao(ex);
        }
        return new EmailSendException("Falha ao enviar e-mail pelo provedor SMTP: mensagem rejeitada ou erro no servidor.", ex);
    }

    private EmailSendException mapearErroGenerico(MailException ex) {
        if (contemAutenticacao(ex)) {
            return erroAutenticacao(ex);
        }
        if (contemTimeout(ex)) {
            return erroComunicacao(ex);
        }
        if (contemConexao(ex)) {
            return erroComunicacao(ex);
        }
        return new EmailSendException("Falha inesperada ao enviar e-mail pelo provedor SMTP.", ex);
    }

    private EmailSendException erroAutenticacao(Exception ex) {
        return new EmailSendException("Falha de autenticação no provedor SMTP.", ex);
    }

    private EmailSendException erroComunicacao(Exception ex) {
        return new EmailSendException(
                "Falha de comunicação com o provedor SMTP: timeout ou indisponibilidade de rede.", ex);
    }

    private boolean contemAutenticacao(Throwable ex) {
        Throwable atual = ex;
        while (atual != null) {
            if (atual instanceof MailAuthenticationException
                    || atual instanceof jakarta.mail.AuthenticationFailedException) {
                return true;
            }
            atual = atual.getCause();
        }
        return false;
    }

    private boolean contemTimeout(Throwable ex) {
        Throwable atual = ex;
        while (atual != null) {
            if (atual instanceof java.net.SocketTimeoutException) {
                return true;
            }
            String nome = atual.getClass().getName().toLowerCase();
            String mensagem = atual.getMessage() == null ? "" : atual.getMessage().toLowerCase();
            if (nome.contains("timeout") || mensagem.contains("timed out") || mensagem.contains("timeout")) {
                return true;
            }
            atual = atual.getCause();
        }
        return false;
    }

    private boolean contemConexao(Throwable ex) {
        Throwable atual = ex;
        while (atual != null) {
            if (atual instanceof java.net.ConnectException
                    || atual instanceof java.net.UnknownHostException
                    || atual instanceof java.net.NoRouteToHostException
                    || (atual instanceof java.io.IOException && atual.getClass().getSimpleName().contains("MailConnect"))) {
                return true;
            }
            String nome = atual.getClass().getName().toLowerCase();
            String mensagem = atual.getMessage() == null ? "" : atual.getMessage().toLowerCase();
            if (nome.contains("connect") || mensagem.contains("couldn't connect") || mensagem.contains("connection refused")
                    || mensagem.contains("connect timed out")) {
                return true;
            }
            atual = atual.getCause();
        }
        return false;
    }
}
