package br.com.compasso.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import br.com.compasso.shared.email.EmailMessage;
import br.com.compasso.shared.email.EmailSender;
import br.com.compasso.usuario.service.LimitadorReautenticacaoSensivel;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.flyway.enabled=true",
        "compasso.email.provider=noop"
})
public abstract class AbstractHttpCookieApiIntegrationTest {

    protected static final String SENHA_PADRAO = "Senha1234";
    protected static final String CAMINHO_LOGIN = "/api/v1/auth/login";

    private static final Pattern TOKEN_NO_CORPO = Pattern.compile("token=([A-Za-z0-9_-]+)");
    private static final AtomicLong SEQUENCIA = new AtomicLong(System.nanoTime() % 1_000_000L);

    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = BancoDeTeste.instancia();

    @LocalServerPort
    protected int port;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    @Autowired
    protected ObjectMapper objectMapper;

    @MockitoBean
    protected EmailSender emailSender;

    @Autowired(required = false)
    private LimitadorReautenticacaoSensivel limitadorReautenticacaoSensivel;

    protected HttpClient httpClient;

    @BeforeEach
    void prepararClienteHttp() {
        if (limitadorReautenticacaoSensivel != null) {
            limitadorReautenticacaoSensivel.limparParaTestes();
        }
        httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    protected static String emailUnico() {
        return "professor" + SEQUENCIA.incrementAndGet() + "@exemplo.test";
    }

    protected static String cnpjUnico() {
        return CnpjTestFactory.gerar(SEQUENCIA.incrementAndGet());
    }

    protected String url(String caminho) {
        return "http://localhost:" + port + caminho;
    }

    protected HttpResponse<String> get(String caminho, String... cookies) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(caminho))).GET();
        adicionarCookies(builder, cookies);
        return httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    protected HttpResponse<String> postJson(String caminho, Map<String, Object> corpo, String csrfToken,
            String... cookies) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(caminho)))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(corpo)));
        if (csrfToken != null) {
            builder.header("X-XSRF-TOKEN", csrfToken);
        }
        adicionarCookies(builder, cookies);
        return httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    protected HttpResponse<String> postJsonSemCsrf(String caminho, Map<String, Object> corpo, String... cookies)
            throws Exception {
        return postJson(caminho, corpo, null, cookies);
    }

    protected HttpResponse<String> postJsonComTokensCsrf(String caminho, Map<String, Object> corpo,
            String cookieToken, String headerToken, String... cookies) throws Exception {
        List<String> todosCookies = new ArrayList<>();
        todosCookies.add("XSRF-TOKEN=" + cookieToken);
        for (String cookie : cookies) {
            if (cookie != null && !cookie.startsWith("XSRF-TOKEN=")) {
                todosCookies.add(cookie);
            }
        }
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url(caminho)))
                .header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", headerToken)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(corpo)));
        adicionarCookies(builder, todosCookies.toArray(String[]::new));
        return httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static void adicionarCookies(HttpRequest.Builder builder, String... cookies) {
        List<String> validos = new ArrayList<>();
        for (String cookie : cookies) {
            if (cookie != null && !cookie.isBlank()) {
                validos.add(cookie);
            }
        }
        if (!validos.isEmpty()) {
            builder.header("Cookie", String.join("; ", validos));
        }
    }

    protected static List<String> setCookies(HttpResponse<?> resposta, String nome) {
        List<String> encontrados = new ArrayList<>();
        for (String valor : resposta.headers().allValues("Set-Cookie")) {
            if (valor.startsWith(nome + "=")) {
                encontrados.add(valor);
            }
        }
        return encontrados;
    }

    protected static String ultimoSetCookie(HttpResponse<?> resposta, String nome) {
        List<String> valores = setCookies(resposta, nome);
        assertThat(valores).as("Set-Cookie %s", nome).isNotEmpty();
        return valores.get(valores.size() - 1);
    }

    protected static String valorCookie(HttpResponse<?> resposta, String nome) {
        String setCookie = ultimoSetCookie(resposta, nome);
        String primeiro = setCookie.split(";", 2)[0];
        int separador = primeiro.indexOf('=');
        return separador >= 0 ? primeiro.substring(separador + 1) : "";
    }

    protected static String parCookie(HttpResponse<?> resposta, String nome) {
        return nome + "=" + valorCookie(resposta, nome);
    }

    protected static boolean temAtributo(String setCookie, String atributo) {
        for (String parte : setCookie.split(";")) {
            if (parte.trim().equalsIgnoreCase(atributo)) {
                return true;
            }
        }
        return false;
    }

    protected static String valorAtributo(String setCookie, String atributo) {
        for (String parte : setCookie.split(";")) {
            String trimmed = parte.trim();
            int sep = trimmed.indexOf('=');
            if (sep > 0 && trimmed.substring(0, sep).equalsIgnoreCase(atributo)) {
                return trimmed.substring(sep + 1);
            }
        }
        return null;
    }

    protected String csrfToken() throws Exception {
        HttpResponse<String> resposta = get("/api/v1/auth/me");
        return valorCookie(resposta, "XSRF-TOKEN");
    }

    protected Map<String, Object> registro(String email, String senha, String cnpj) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("email", email);
        corpo.put("senha", senha);
        corpo.put("nome", "Professor Teste");
        corpo.put("razaoSocial", "Professor Teste ME");
        corpo.put("cnpj", cnpj);
        corpo.put("emailContato", "contato." + email);
        corpo.put("telefoneContato", "11999999999");
        return corpo;
    }

    protected void registrar(String email, String senha, String cnpj, String csrfToken) throws Exception {
        HttpResponse<String> resposta = postJson("/api/v1/auth/register", registro(email, senha, cnpj), csrfToken,
                "XSRF-TOKEN=" + csrfToken);
        assertThat(resposta.statusCode()).as("registro").isEqualTo(202);
    }

    protected String tokenDeVerificacao(String email) {
        return ultimoToken(email, "Confirme seu e-mail no Compasso");
    }

    protected String ultimoToken(String email, String assunto) {
        ArgumentCaptor<EmailMessage> captura = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailSender, atLeastOnce()).enviar(captura.capture());

        String corpo = captura.getAllValues().stream()
                .filter(mensagem -> mensagem.destinatario().equals(email) && mensagem.assunto().equals(assunto))
                .reduce((primeira, segunda) -> segunda)
                .map(EmailMessage::corpo)
                .orElseThrow(() -> new AssertionError(
                        "Nenhum e-mail com assunto '" + assunto + "' foi enviado para " + email));

        Matcher matcher = TOKEN_NO_CORPO.matcher(corpo);
        assertThat(matcher.find()).as("token presente no corpo do e-mail").isTrue();
        return matcher.group(1);
    }

    protected SessaoHttp loginAutenticado() throws Exception {
        String csrfToken = csrfToken();
        String email = emailUnico();
        String cnpj = cnpjUnico();
        registrar(email, SENHA_PADRAO, cnpj, csrfToken);
        String tokenVerificacao = tokenDeVerificacao(email);
        HttpResponse<String> verificacao = postJson("/api/v1/auth/verify-email", Map.of("token", tokenVerificacao),
                csrfToken, "XSRF-TOKEN=" + csrfToken);
        assertThat(verificacao.statusCode()).as("verificação").isEqualTo(204);

        HttpResponse<String> login = postJson(CAMINHO_LOGIN, Map.of("email", email, "senha", SENHA_PADRAO),
                csrfToken, "XSRF-TOKEN=" + csrfToken);
        assertThat(login.statusCode()).as("login").isEqualTo(204);

        String csrfLogin = valorCookie(login, "XSRF-TOKEN");
        String jsessionid = parCookie(login, "JSESSIONID");
        return new SessaoHttp(email, SENHA_PADRAO, cnpj, csrfLogin, jsessionid, login);
    }

    protected void aceitarDocumentosLegais(SessaoHttp sessao) throws Exception {
        HttpResponse<String> resposta = postJson("/api/v1/legal/acceptances",
                Map.of("termosVersao", "1.0", "politicaVersao", "1.0"),
                sessao.csrfToken(), "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(resposta.statusCode()).as("aceite legal").isEqualTo(204);
    }

    protected JsonNode json(HttpResponse<String> resposta) throws Exception {
        return objectMapper.readTree(resposta.body());
    }

    protected record SessaoHttp(String email, String senha, String cnpj, String csrfToken, String jsessionid,
            HttpResponse<String> respostaLogin) {
    }

    /** Container compartilhado por todas as classes de teste de API desta JVM. */
    private static final class BancoDeTeste {

        private static PostgreSQLContainer instancia;

        private BancoDeTeste() {
        }

        static synchronized PostgreSQLContainer instancia() {
            if (instancia == null) {
                instancia = new PostgreSQLContainer(DockerImageName.parse(
                        System.getenv().getOrDefault("POSTGRES_TEST_IMAGE", "postgres:17.11-alpine")))
                        .withInitScript("db/create-test-roles.sql");
                instancia.start();
            }
            return instancia;
        }
    }
}
