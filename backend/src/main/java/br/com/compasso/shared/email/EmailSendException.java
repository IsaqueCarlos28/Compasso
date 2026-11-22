package br.com.compasso.shared.email;

/**
 * Falha segura ao enviar e-mail por um provedor externo. A mensagem não deve
 * conter chaves, tokens, conteúdo de mensagens, destinatários ou respostas
 * brutas do provedor.
 */
public class EmailSendException extends RuntimeException {

    public EmailSendException(String message) {
        super(message);
    }

    public EmailSendException(String message, Throwable cause) {
        super(message, cause);
    }
}
