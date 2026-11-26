package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import jakarta.servlet.http.Cookie;

@TestPropertySource(properties = {
        "SESSION_COOKIE_SECURE=true",
        "SESSION_COOKIE_SAME_SITE=Strict"
})
class CookieSecurityAttributesSecureStrictApiTest extends AbstractApiIntegrationTest {

    @Test
    void cookieCsrfRecebeSecureESameSiteConfiguradosESemHttpOnly() throws Exception {
        MvcResult resultado = mockMvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized()).andReturn();

        Cookie csrf = ultimoCookie(resultado, "XSRF-TOKEN");
        assertThat(csrf).as("cookie XSRF-TOKEN").isNotNull();
        assertThat(csrf.isHttpOnly()).as("XSRF-TOKEN deve permanecer legível pelo frontend").isFalse();

        String setCookie = ultimoSetCookie(resultado, "XSRF-TOKEN");
        assertThat(setCookie).as("Set-Cookie XSRF-TOKEN").contains("Path=/");
        assertThat(setCookie).as("Set-Cookie XSRF-TOKEN").containsIgnoringCase("SameSite=Strict");
        assertThat(setCookie).as("Set-Cookie XSRF-TOKEN").containsPattern("(?i)(^|;\\s*)Secure(;|$)");
    }

    @Test
    void cookieSessaoRecebeSecureHttpOnlyESameSiteConfigurados() throws Exception {
        MvcResult login = loginAutenticado();

        String setCookieCriacao = ultimoSetCookie(login, "JSESSIONID");
        assertThat(setCookieCriacao).as("Set-Cookie JSESSIONID criação").containsIgnoringCase("HttpOnly");
        assertThat(setCookieCriacao).as("Set-Cookie JSESSIONID criação").containsIgnoringCase("SameSite=Strict");
        assertThat(setCookieCriacao).as("Set-Cookie JSESSIONID criação").containsPattern("(?i)(^|;\\s*)Secure(;|$)");

        Csrf csrf = csrfDaResposta(login);
        MockHttpSession sessao = sessaoDo(login);
        MvcResult logout = postJson("/api/v1/auth/logout", Map.of(), csrf, sessao)
                .andExpect(status().isNoContent())
                .andReturn();

        String setCookieExclusao = ultimoSetCookie(logout, "JSESSIONID");
        assertThat(setCookieExclusao).as("Set-Cookie JSESSIONID exclusão").containsIgnoringCase("HttpOnly");
        assertThat(setCookieExclusao).as("Set-Cookie JSESSIONID exclusão").containsIgnoringCase("SameSite=Strict");
        assertThat(setCookieExclusao).as("Set-Cookie JSESSIONID exclusão").containsPattern("(?i)(^|;\\s*)Secure(;|$)");
        assertThat(setCookieExclusao).containsIgnoringCase("Max-Age=0");
    }

    @Test
    void autenticacaoECsrfContinuamFuncionandoComSecureEStrict() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        getJson("/api/v1/professor", conta.sessao()).andExpect(status().isOk());

        postJsonSemCsrf("/api/v1/auth/logout", Map.of(), conta.sessao())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        postJsonComTokensCsrf("/api/v1/auth/logout", Map.of(), conta.csrf().token(), "token-divergente", conta.sessao())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        postJson("/api/v1/auth/logout", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
    }

    private MvcResult loginAutenticado() throws Exception {
        Csrf csrf = csrf();
        String email = emailUnico();
        String cnpj = cnpjUnico();
        registrar(email, SENHA_PADRAO, cnpj, csrf);
        String token = tokenDeVerificacao(email);
        postJson("/api/v1/auth/verify-email", Map.of("token", token), csrf, null)
                .andExpect(status().isNoContent());
        return postJson(CAMINHO_LOGIN, Map.of("email", email, "senha", SENHA_PADRAO), csrf, null)
                .andExpect(status().isNoContent())
                .andReturn();
    }

    private static Cookie ultimoCookie(MvcResult resultado, String nome) {
        Cookie encontrado = null;
        for (Cookie cookie : resultado.getResponse().getCookies()) {
            if (nome.equals(cookie.getName())) {
                encontrado = cookie;
            }
        }
        return encontrado;
    }

    private static String ultimoSetCookie(MvcResult resultado, String nome) {
        List<String> headers = resultado.getResponse().getHeaders("Set-Cookie");
        String encontrado = null;
        for (String header : headers) {
            if (header.startsWith(nome + "=")) {
                encontrado = header;
            }
        }
        assertThat(encontrado).as("Set-Cookie %s", nome).isNotNull();
        return encontrado;
    }
}
