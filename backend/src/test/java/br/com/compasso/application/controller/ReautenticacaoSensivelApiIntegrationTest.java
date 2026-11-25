package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.LimitadorReautenticacaoSensivel;

import tools.jackson.databind.JsonNode;

class ReautenticacaoSensivelApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_EXPORTACAO = "/api/v1/account/exportacao";
    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";

    @Autowired
    private LimitadorReautenticacaoSensivel limitadorReautenticacaoSensivel;

    @Test
    void tentativasIncorretasNaExportacaoBloqueiamCom429() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        for (int i = 0; i < 4; i++) {
            MvcResult resultado = postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"),
                    conta.csrf(), conta.sessao())
                    .andExpect(status().isForbidden())
                    .andReturn();
            assertThat(json(resultado).get("code").asText()).isEqualTo(ErrorCodes.FORBIDDEN);
        }

        MvcResult bloqueado = postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests())
                .andReturn();
        JsonNode body = json(bloqueado);
        assertThat(body.get("code").asText()).isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
        assertThat(bloqueado.getResponse().getHeader("Retry-After")).isNotBlank();
    }

    @Test
    void limiteEhCompartilhadoEntreExportacaoEEncerramento() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        for (int i = 0; i < 4; i++) {
            postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                    .andExpect(status().isForbidden());
        }

        MvcResult bloqueado = postJson(CAMINHO_ENCERRAMENTO,
                Map.of("senha", "SenhaErrada1", "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests())
                .andReturn();
        assertThat(json(bloqueado).get("code").asText()).isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
    }

    @Test
    void senhaCorretaAposBloqueioContinuaBloqueada() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        for (int i = 0; i < 4; i++) {
            postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                    .andExpect(status().isForbidden());
        }
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests());

        MvcResult resultado = postJson(CAMINHO_EXPORTACAO, Map.of("senha", SENHA_PADRAO),
                conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests())
                .andReturn();
        assertThat(json(resultado).get("code").asText()).isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
    }

    @Test
    void loginNormalFuncionaComReautenticacaoSensivelBloqueada() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        for (int i = 0; i < 5; i++) {
            try {
                postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao());
            } catch (AssertionError ignorado) {
                // status já verificado no fluxo normal; aqui só precisamos atingir o bloqueio
            }
        }

        // garante que bloqueio está ativo
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests());

        Csrf csrf = csrf();
        postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrf, null)
                .andExpect(status().isNoContent());
    }

    @Test
    void concorrenciaNaoUltrapassaLimiteNoEndpoint() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        int threads = 12;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch pronto = new CountDownLatch(threads);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger proibidos = new AtomicInteger();
        AtomicInteger limitados = new AtomicInteger();

        try {
            var futures = new java.util.ArrayList<Future<?>>();
            for (int i = 0; i < threads; i++) {
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    largada.await(5, TimeUnit.SECONDS);
                    MvcResult r = mockMvc.perform(post(CAMINHO_EXPORTACAO)
                            .session(conta.sessao())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()))
                            .header("X-XSRF-TOKEN", conta.csrf().token())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("senha", "SenhaErrada1"))))
                            .andReturn();
                    int status = r.getResponse().getStatus();
                    if (status == 403) proibidos.incrementAndGet();
                    if (status == 429) limitados.incrementAndGet();
                    return null;
                }));
            }
            assertThat(pronto.await(5, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            for (Future<?> f : futures) {
                f.get(20, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }

        assertThat(proibidos.get() + limitados.get()).isEqualTo(threads);
        assertThat(proibidos.get()).isLessThan(LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS);
        assertThat(limitados.get()).isGreaterThan(0);
    }
}
