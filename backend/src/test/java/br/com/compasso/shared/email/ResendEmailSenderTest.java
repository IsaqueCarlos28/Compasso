package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.io.IOException;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.http.HttpClient;
import java.time.Duration;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

class ResendEmailSenderTest {

    private static final String REMETENTE = "onboarding@resend.dev";

    @Test
    void deveEnviarEmailComPayloadCorretoEInterpretarId() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(ResendEmailConfig.BASE_URL)
                .defaultHeader("Authorization", "Bearer chave-teste");
        MockRestServiceServer mockServer = MockRestServiceServer.bindTo(builder).build();
        ResendEmailSender sender = new ResendEmailSender(builder.build(), REMETENTE);

        mockServer.expect(requestTo(ResendEmailConfig.BASE_URL + ResendEmailConfig.EMAILS_PATH))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer chave-teste"))
                .andExpect(content().json("""
                        {
                          "from": "onboarding@resend.dev",
                          "to": "usuario@exemplo.test",
                          "subject": "Assunto de teste",
                          "text": "Corpo em texto puro"
                        }
                        """))
                .andRespond(withSuccess("{\"id\":\"email-id-123\"}", MediaType.APPLICATION_JSON));

        sender.enviar(new EmailMessage("usuario@exemplo.test", "Assunto de teste", "Corpo em texto puro"));

        mockServer.verify();
    }

    @Test
    void deveFalharQuandoRespostaDeSucessoNaoTrazId() {
        ResendEmailSender sender = senderComResposta(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("identificador ausente")
                .hasNoCause();
    }

    @Test
    void deveMapearErro400() {
        assertErroHttp(400, "HTTP 400");
    }

    @Test
    void deveMapearErro401() {
        assertErroHttp(401, "HTTP 401");
    }

    @Test
    void deveMapearErro403() {
        assertErroHttp(403, "HTTP 403");
    }

    @Test
    void deveMapearErro429() {
        assertErroHttp(429, "HTTP 429");
    }

    @Test
    void deveMapearErro5xx() {
        assertErroHttp(503, "HTTP 503");
    }

    @Test
    void deveTratarIndisponibilidadeDeRede() {
        RestClient restClient = RestClient.builder()
                .baseUrl("http://127.0.0.1:1")
                .build();
        ResendEmailSender sender = new ResendEmailSender(restClient, REMETENTE);

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("indisponibilidade de rede")
                .hasCauseInstanceOf(ResourceAccessException.class);
    }

    @Test
    void deveTratarTimeout() throws Exception {
        try (ServerSocket serverSocket = new ServerSocket(0)) {
            aceitarConexaoSemResposta(serverSocket);

            HttpClient httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofMillis(200))
                    .build();
            JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
            requestFactory.setReadTimeout(Duration.ofMillis(200));

            RestClient restClient = RestClient.builder()
                    .baseUrl("http://127.0.0.1:" + serverSocket.getLocalPort())
                    .requestFactory(requestFactory)
                    .build();
            ResendEmailSender sender = new ResendEmailSender(restClient, REMETENTE);

            assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                    .isInstanceOf(EmailSendException.class)
                    .hasMessageContaining("timeout ou indisponibilidade de rede")
                    .hasCauseInstanceOf(ResourceAccessException.class);
        }
    }

    private void assertErroHttp(int status, String trechoEsperado) {
        ResendEmailSender sender = senderComResposta(withStatus(HttpStatus.valueOf(status))
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"message\":\"detalhe sensivel\"}"));

        assertThatThrownBy(() -> sender.enviar(mensagemPadrao()))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining(trechoEsperado)
                .satisfies(ex -> assertThat(ex.getMessage()).doesNotContain("detalhe sensivel"))
                .hasNoCause();
    }

    private ResendEmailSender senderComResposta(org.springframework.test.web.client.ResponseCreator resposta) {
        RestClient.Builder builder = RestClient.builder().baseUrl(ResendEmailConfig.BASE_URL);
        MockRestServiceServer mockServer = MockRestServiceServer.bindTo(builder).build();
        mockServer.expect(requestTo(ResendEmailConfig.BASE_URL + ResendEmailConfig.EMAILS_PATH))
                .andRespond(resposta);
        return new ResendEmailSender(builder.build(), REMETENTE);
    }

    private EmailMessage mensagemPadrao() {
        return new EmailMessage("usuario@exemplo.test", "Assunto", "Corpo");
    }

    /** Aceita uma conexão e não responde, permitindo simular timeout de leitura. */
    private static void aceitarConexaoSemResposta(ServerSocket serverSocket) {
        java.lang.Thread thread = new java.lang.Thread(() -> {
            try (Socket ignored = serverSocket.accept()) {
                java.lang.Thread.sleep(2_000);
            } catch (IOException | InterruptedException ignored) {
                // Encerramento do teste fecha o socket.
            }
        });
        thread.setDaemon(true);
        thread.start();
    }
}
