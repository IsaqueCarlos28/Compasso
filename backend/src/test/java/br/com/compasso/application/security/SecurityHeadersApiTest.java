package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;

class SecurityHeadersApiTest extends AbstractApiIntegrationTest {

    @Test
    void respostasPublicasEAutenticadasIncluemHeadersDeSegurancaAtuais() throws Exception {
        MvcResult publico = mockMvc.perform(get("/actuator/health")).andExpect(status().isOk()).andReturn();
        assertHeadersBasicos(publico);

        ContaTeste conta = contaComAceite();
        MvcResult autenticado = getJson("/api/v1/professor", conta.sessao()).andExpect(status().isOk()).andReturn();
        assertHeadersBasicos(autenticado);
    }

    @Test
    void respostasDeErroEMutaveisIncluemHeadersDeSegurancaAtuais() throws Exception {
        ContaTeste conta = contaComAceite();
        MvcResult erro = getJson("/api/v1/nao-existe-xyz", conta.sessao()).andExpect(status().isNotFound()).andReturn();
        assertHeadersBasicos(erro);

        MvcResult mutavel = postJson("/api/v1/auth/logout", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent()).andReturn();
        assertHeadersBasicos(mutavel);
    }

    @Test
    void exportacaoIncluiHeadersDeSegurancaAtuais() throws Exception {
        ContaTeste conta = contaComAceite();
        MvcResult exportacao = postJson("/api/v1/account/exportacao", Map.of("senha", SENHA_PADRAO),
                conta.csrf(), conta.sessao()).andExpect(status().isOk()).andReturn();
        assertHeadersBasicos(exportacao);
        assertThat(exportacao.getResponse().getContentType()).contains("text/csv");
    }

    private void assertHeadersBasicos(MvcResult resultado) {
        var response = resultado.getResponse();
        assertThat(response.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(response.getHeader("X-Frame-Options")).isEqualTo("DENY");
        assertThat(response.getHeader("X-XSS-Protection")).isEqualTo("0");
        assertThat(response.getHeader("Cache-Control")).contains("no-cache").contains("no-store");
        assertThat(response.getHeader("X-Request-Id")).isNotBlank();
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }
}
