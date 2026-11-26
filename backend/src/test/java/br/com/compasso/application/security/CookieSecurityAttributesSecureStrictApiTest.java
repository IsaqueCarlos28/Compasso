package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

import br.com.compasso.support.AbstractHttpCookieApiIntegrationTest;

@TestPropertySource(properties = {
        "SESSION_COOKIE_SECURE=true",
        "SESSION_COOKIE_SAME_SITE=Strict"
})
class CookieSecurityAttributesSecureStrictApiTest extends AbstractHttpCookieApiIntegrationTest {

    @Test
    void cookieCsrfRecebeSecureESameSiteConfiguradosESemHttpOnly() throws Exception {
        HttpResponse<String> resposta = get("/api/v1/auth/me");

        assertThat(resposta.statusCode()).isEqualTo(401);
        String setCookie = ultimoSetCookie(resposta, "XSRF-TOKEN");
        assertThat(setCookie).as("Set-Cookie XSRF-TOKEN").contains("Path=/");
        assertThat(valorAtributo(setCookie, "SameSite")).as("SameSite XSRF-TOKEN").isEqualToIgnoringCase("Strict");
        assertThat(temAtributo(setCookie, "Secure")).as("Secure presente no XSRF-TOKEN").isTrue();
        assertThat(temAtributo(setCookie, "HttpOnly")).as("HttpOnly ausente no XSRF-TOKEN").isFalse();
    }

    @Test
    void cookieSessaoRecebeSecureHttpOnlyESameSiteConfigurados() throws Exception {
        SessaoHttp sessao = loginAutenticado();
        HttpResponse<String> login = sessao.respostaLogin();

        String criacao = ultimoSetCookie(login, "JSESSIONID");
        assertThat(temAtributo(criacao, "HttpOnly")).as("HttpOnly JSESSIONID criação").isTrue();
        assertThat(valorAtributo(criacao, "SameSite")).as("SameSite JSESSIONID criação").isEqualToIgnoringCase("Strict");
        assertThat(temAtributo(criacao, "Secure")).as("Secure presente no JSESSIONID criação").isTrue();

        HttpResponse<String> logout = postJson("/api/v1/auth/logout", Map.of(), sessao.csrfToken(),
                "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(logout.statusCode()).isEqualTo(204);

        String exclusao = ultimoSetCookie(logout, "JSESSIONID");
        assertThat(temAtributo(exclusao, "HttpOnly")).as("HttpOnly JSESSIONID exclusão").isTrue();
        assertThat(valorAtributo(exclusao, "SameSite")).as("SameSite JSESSIONID exclusão").isEqualToIgnoringCase("Strict");
        assertThat(temAtributo(exclusao, "Secure")).as("Secure presente no JSESSIONID exclusão").isTrue();
        assertThat(valorAtributo(exclusao, "Max-Age")).as("Max-Age JSESSIONID exclusão").isEqualTo("0");
    }

    @Test
    void autenticacaoECsrfContinuamFuncionandoComSecureEStrict() throws Exception {
        SessaoHttp sessao = loginAutenticado();
        aceitarDocumentosLegais(sessao);

        HttpResponse<String> autenticado = get("/api/v1/professor",
                "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(autenticado.statusCode()).isEqualTo(200);

        HttpResponse<String> semCsrf = postJsonSemCsrf("/api/v1/auth/logout", Map.of(),
                "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(semCsrf.statusCode()).isEqualTo(403);
        assertThat(json(semCsrf).get("code").asString()).isEqualTo("FORBIDDEN");

        HttpResponse<String> csrfDivergente = postJsonComTokensCsrf("/api/v1/auth/logout", Map.of(),
                sessao.csrfToken(), "token-divergente", sessao.jsessionid());
        assertThat(csrfDivergente.statusCode()).isEqualTo(403);
        assertThat(json(csrfDivergente).get("code").asString()).isEqualTo("FORBIDDEN");

        HttpResponse<String> logout = postJson("/api/v1/auth/logout", Map.of(), sessao.csrfToken(),
                "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(logout.statusCode()).isEqualTo(204);
    }

    @Test
    void encerramentoDeContaExpiraCookieSessaoComSecureEStrict() throws Exception {
        SessaoHttp sessao = loginAutenticado();

        HttpResponse<String> encerramento = postJson("/api/v1/account/encerramento",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), sessao.csrfToken(),
                "XSRF-TOKEN=" + sessao.csrfToken(), sessao.jsessionid());
        assertThat(encerramento.statusCode()).isEqualTo(204);

        String exclusao = ultimoSetCookie(encerramento, "JSESSIONID");
        assertThat(temAtributo(exclusao, "HttpOnly")).as("HttpOnly JSESSIONID exclusão encerramento").isTrue();
        assertThat(valorAtributo(exclusao, "SameSite")).as("SameSite JSESSIONID exclusão encerramento")
                .isEqualToIgnoringCase("Strict");
        assertThat(temAtributo(exclusao, "Secure")).as("Secure presente no JSESSIONID exclusão encerramento")
                .isTrue();
        assertThat(valorAtributo(exclusao, "Max-Age")).as("Max-Age JSESSIONID exclusão encerramento")
                .isEqualTo("0");
        assertThat(exclusao).as("Path JSESSIONID exclusão encerramento").contains("Path=/");

        HttpResponse<String> aposEncerramento = get("/api/v1/auth/me", sessao.jsessionid());
        assertThat(aposEncerramento.statusCode()).isEqualTo(401);
    }
}
