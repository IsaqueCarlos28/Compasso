package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;

class RecuperacaoSenhaSessaoApiIntegrationTest extends AbstractApiIntegrationTest {

    @Test
    void recuperacaoDeSenhaInvalidaSessoesAnterioresDoUsuario() throws Exception {
        Csrf csrf = csrf();
        ContaTeste conta = contaAutenticada();
        MockHttpSession sessaoAntiga = conta.sessao();
        String novaSenha = "NovaSenha123";

        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());

        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", novaSenha), csrf, null)
                .andExpect(status().isNoContent());

        getJson("/api/v1/auth/me", sessaoAntiga)
                .andExpect(status().isUnauthorized());

        postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", novaSenha), csrf, null)
                .andExpect(status().isNoContent());
        postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrf, null)
                .andExpect(status().isUnauthorized());
    }

    @Test
    void recuperacaoInvalidaNaoInvalidaSessaoExistente() throws Exception {
        Csrf csrf = csrf();
        ContaTeste conta = contaAutenticada();

        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", "token-invalido", "novaSenha", "NovaSenha123"), csrf, null)
                .andExpect(status().isConflict());

        getJson("/api/v1/auth/me", conta.sessao())
                .andExpect(status().isOk());
    }

    @Test
    void recuperacaoNaoInvalidaSessoesDeOutroUsuario() throws Exception {
        Csrf csrf = csrf();
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        String novaSenha = "NovaSenha123";

        postJson("/api/v1/auth/password-recovery", Map.of("email", contaA.email()), csrf, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(contaA.email());
        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", novaSenha), csrf, null)
                .andExpect(status().isNoContent());

        getJson("/api/v1/auth/me", contaA.sessao()).andExpect(status().isUnauthorized());
        MvcResult meB = getJson("/api/v1/auth/me", contaB.sessao()).andExpect(status().isOk()).andReturn();
        assertThat(json(meB).get("email").asText()).isEqualTo(contaB.email());
    }
}
