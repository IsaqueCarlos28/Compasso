package br.com.compasso.shared.email;

import org.springframework.http.MediaType;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * Adaptador Resend via API REST. Traduz a mensagem interna para a requisição
 * HTTP do provedor; não contém regras de negócio nem conhece módulos de conta.
 */
public class ResendEmailSender implements EmailSender {

    private final RestClient restClient;
    private final String remetente;

    public ResendEmailSender(RestClient restClient, String remetente) {
        this.restClient = restClient;
        this.remetente = remetente;
    }

    @Override
    public void enviar(EmailMessage mensagem) {
        ResendEmailRequest payload = new ResendEmailRequest(
                remetente,
                mensagem.destinatario(),
                mensagem.assunto(),
                mensagem.corpo());

        try {
            ResendEmailResponse resposta = restClient.post()
                    .uri(ResendEmailConfig.EMAILS_PATH)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(ResendEmailResponse.class);

            if (resposta == null || resposta.id() == null || resposta.id().isBlank()) {
                throw new EmailSendException("Resposta inválida do provedor de e-mail: identificador ausente.");
            }
        } catch (EmailSendException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            throw mapearErroHttp(ex.getStatusCode().value());
        } catch (ResourceAccessException ex) {
            throw new EmailSendException(
                    "Falha de comunicação com o provedor de e-mail: timeout ou indisponibilidade de rede.", ex);
        } catch (RuntimeException ex) {
            throw new EmailSendException("Falha inesperada ao enviar e-mail pelo provedor.");
        }
    }

    private EmailSendException mapearErroHttp(int statusCode) {
        return switch (statusCode) {
            case 400 -> new EmailSendException("Requisição inválida ao provedor de e-mail (HTTP 400).");
            case 401 -> new EmailSendException("Autenticação inválida no provedor de e-mail (HTTP 401).");
            case 403 -> new EmailSendException(
                    "Operação não autorizada pelo provedor de e-mail (HTTP 403). Verifique o remetente e as permissões.");
            case 429 -> new EmailSendException("Limite de requisições excedido no provedor de e-mail (HTTP 429).");
            default -> {
                if (statusCode >= 500 && statusCode < 600) {
                    yield new EmailSendException(
                            "Falha no provedor de e-mail (HTTP %d).".formatted(statusCode));
                }
                yield new EmailSendException(
                        "Erro inesperado do provedor de e-mail (HTTP %d).".formatted(statusCode));
            }
        };
    }

    record ResendEmailRequest(String from, String to, String subject, String text) {
    }

    record ResendEmailResponse(String id) {
    }
}
