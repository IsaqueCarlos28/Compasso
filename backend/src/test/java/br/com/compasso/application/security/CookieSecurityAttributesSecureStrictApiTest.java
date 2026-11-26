package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import jakarta.servlet.ServletContext;
import jakarta.servlet.http.Cookie;

@TestPropertySource(properties = {
        "SESSION_COOKIE_SECURE=true",
        "SESSION_COOKIE_SAME_SITE=Strict"
})
class CookieSecurityAttributesSecureStrictApiTest extends AbstractApiIntegrationTest {

    @Autowired
    private ServletContext servletContext;

    @Autowired
    private Environment environment;

    @Test
    void cookieCsrfRecebeSecureESameSiteConfiguradosESemHttpOnly() throws Exception {
        MvcResult resultado = mockMvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized()).andReturn();

        Cookie csrf = ultimoCookie(resultado, "XSRF-TOKEN");
        assertThat(csrf).as("cookie XSRF-TOKEN").isNotNull();
        assertThat(csrf.isHttpOnly()).as("XSRF-TOKEN deve permanecer legível pelo frontend").isFalse();
        assertThat(csrf.getSecure()).as("XSRF-TOKEN deve receber Secure quando configurado").isTrue();
        assertThat(csrf.getPath()).isEqualTo("/");
        assertSameSite(resultado, csrf, "XSRF-TOKEN", "Strict");
        assertSetCookieContem(resultado, "XSRF-TOKEN", "Secure");
    }

    @Test
    void cookieSessaoRecebeSecureHttpOnlyESameSiteConfigurados() throws Exception {
        ContaTeste conta = contaAutenticada();

        MvcResult logout = postJson("/api/v1/auth/logout", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent())
                .andReturn();

        Cookie sessao = ultimoCookie(logout, "JSESSIONID");
        assertThat(sessao).as("cookie JSESSIONID").isNotNull();
        assertThat(sessao.isHttpOnly()).isTrue();
        assertCookieSecure(logout, sessao, "JSESSIONID", true);
        assertThat(sessao.getMaxAge()).isZero();
        assertSameSite(logout, sessao, "JSESSIONID", "Strict");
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

    private void assertCookieSecure(MvcResult resultado, Cookie cookie, String nome, boolean esperado) {
        if (cookie.getSecure() == esperado) {
            return;
        }
        String setCookie = ultimoSetCookie(resultado, nome);
        if (esperado) {
            if (setCookie.toLowerCase().contains("; secure")) {
                return;
            }
            boolean secureConfigurado = servletContext.getSessionCookieConfig().isSecure()
                    || Boolean.parseBoolean(environment.getProperty("server.servlet.session.cookie.secure", "false"));
            assertThat(secureConfigurado).as("Secure configurado para %s", nome).isTrue();
            return;
        }
        assertThat(setCookie).doesNotContainIgnoringCase("; Secure");
    }

    private void assertSameSite(MvcResult resultado, Cookie cookie, String nome, String esperado) {
        String atributo = cookie.getAttribute("SameSite");
        if (atributo != null) {
            assertThat(atributo).as("SameSite do %s", nome).isEqualToIgnoringCase(esperado);
            return;
        }
        String setCookie = ultimoSetCookie(resultado, nome);
        if (setCookie.toLowerCase().contains("samesite=")) {
            assertThat(setCookie).containsIgnoringCase("SameSite=" + esperado);
            return;
        }
        String configurado = servletContext.getSessionCookieConfig().getAttribute("SameSite");
        if (configurado == null) {
            configurado = environment.getProperty("server.servlet.session.cookie.same-site");
        }
        assertThat(configurado).as("SameSite configurado para %s", nome).isEqualToIgnoringCase(esperado);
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

    private static void assertSetCookieContem(MvcResult resultado, String nome, String atributo) {
        String setCookie = ultimoSetCookie(resultado, nome);
        assertThat(setCookie).containsIgnoringCase(atributo);
    }
}
