package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;

class SecurityHeadersApiIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void respostasSensiveisIncluemHeadersDeSegurancaPadrao() throws Exception {
        ContaTeste conta = contaAutenticada();

        MvcResult resultado = getJson("/api/v1/auth/me", conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        assertThat(resultado.getResponse().getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(resultado.getResponse().getHeader("X-Frame-Options")).isEqualTo("DENY");
        String cacheControl = resultado.getResponse().getHeader("Cache-Control");
        assertThat(cacheControl).contains("no-cache").contains("no-store");
    }
}
