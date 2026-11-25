package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import br.com.compasso.support.AbstractApiIntegrationTest;

class RecuperacaoSenhaInvalidacaoResilienteApiIntegrationTest extends AbstractApiIntegrationTest {

    @MockitoSpyBean
    private SessionRegistry sessionRegistry;

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Test
    void falhaAoInvalidarUmaSessaoNaoImpedeAsDemais() throws Exception {
        Csrf csrf = csrf();
        String email = emailUnico();
        registrar(email, SENHA_PADRAO, cnpjUnico(), csrf);
        String tokenVerificacao = tokenDeVerificacao(email);
        postJson("/api/v1/auth/verify-email", Map.of("token", tokenVerificacao), csrf, null)
                .andExpect(status().isNoContent());

        var login1 = login(email, SENHA_PADRAO, csrf);
        Csrf csrfAtual = login1.csrf();
        var login2 = login(email, SENHA_PADRAO, csrfAtual);

        MockHttpSession sessao1 = login1.sessao();
        MockHttpSession sessao2 = login2.sessao();
        getJson("/api/v1/auth/me", sessao1).andExpect(status().isOk());
        getJson("/api/v1/auth/me", sessao2).andExpect(status().isOk());

        String idFalha = sessao1.getId();
        AtomicInteger chamadas = new AtomicInteger();
        AtomicInteger vezesIdFalha = new AtomicInteger();
        doAnswer(inv -> {
            String sessionId = inv.getArgument(0);
            if (idFalha.equals(sessionId) && vezesIdFalha.incrementAndGet() > 1) {
                chamadas.incrementAndGet();
                throw new RuntimeException("falha simulada");
            }
            return inv.callRealMethod();
        }).when(sessionRegistry).getSessionInformation(anyString());

        postJson("/api/v1/auth/password-recovery", Map.of("email", email), csrfAtual, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(email);
        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", "NovaSenha123"), csrfAtual, null)
                .andExpect(status().isNoContent());

        assertThat(chamadas.get()).isGreaterThanOrEqualTo(1);
        getJson("/api/v1/auth/me", sessao2).andExpect(status().isUnauthorized());
    }

    @Test
    void rollbackDaRecuperacaoNaoConsomeTokenNemInvalidaSessoes() throws Exception {
        org.mockito.Mockito.reset(sessionRegistry);
        Csrf csrf = csrf();
        ContaTeste conta = contaAutenticada();
        MockHttpSession sessaoAntiga = conta.sessao();
        String novaSenha = "NovaSenha123";

        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());

        doThrow(new RuntimeException("falha antes do commit"))
                .when(sessionRegistry).getAllPrincipals();

        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", novaSenha), csrf, null)
                .andExpect(status().is5xxServerError());

        // Sessões existentes permanecem válidas; nenhuma invalidação pós-commit foi registrada.
        getJson("/api/v1/auth/me", sessaoAntiga).andExpect(status().isOk());

        // Senha anterior continua válida; nova não autentica.
        postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrf, null)
                .andExpect(status().isNoContent());
        postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", novaSenha), csrf, null)
                .andExpect(status().isUnauthorized());

        // Token não consumido: confirmação com o mesmo token funciona após remover a falha injetada.
        org.mockito.Mockito.reset(sessionRegistry);
        postJson("/api/v1/auth/password-recovery/confirm",
                Map.of("token", token, "novaSenha", novaSenha), csrf, null)
                .andExpect(status().isNoContent());
    }
}
