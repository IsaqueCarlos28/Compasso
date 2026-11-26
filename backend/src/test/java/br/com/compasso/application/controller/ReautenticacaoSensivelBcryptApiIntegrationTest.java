package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;

class ReautenticacaoSensivelBcryptApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_EXPORTACAO = "/api/v1/account/exportacao";

    @MockitoSpyBean
    private PasswordEncoder passwordEncoder;

    @AfterEach
    void resetSpy() {
        org.mockito.Mockito.reset(passwordEncoder);
    }

    @Test
    void bloqueioNaoExecutaBcryptERajadaConcorrenteRespeitaReservas() throws Exception {
        ContaTeste conta = contaComAceite();
        AtomicInteger bcrypt = contadorBcrypt();

        for (int i = 0; i < 4; i++) {
            postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                    .andExpect(status().isForbidden());
        }
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests());

        int aposBloqueio = bcrypt.get();
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests());
        assertThat(bcrypt.get()).isEqualTo(aposBloqueio);
    }

    @Test
    void rajadaConcorrenteNaoExecutaMaisMatchesQueReservasAutorizadas() throws Exception {
        ContaTeste conta = contaComAceite();
        AtomicInteger bcrypt = contadorBcrypt();
        int threads = 12;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch pronto = new CountDownLatch(threads);
        CountDownLatch largada = new CountDownLatch(1);

        try {
            var futures = new java.util.ArrayList<Future<Integer>>();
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
                    return r.getResponse().getStatus();
                }));
            }
            assertThat(pronto.await(5, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            for (Future<Integer> f : futures) f.get(20, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }

        assertThat(bcrypt.get()).isLessThanOrEqualTo(5);
    }

    @Test
    void excecaoRealDuranteMatchesLiberaReserva() throws Exception {
        ContaTeste conta = contaComAceite();
        AtomicInteger bcrypt = new AtomicInteger();
        AtomicInteger falhasInjetadas = new AtomicInteger();

        doAnswer(inv -> {
            bcrypt.incrementAndGet();
            if (falhasInjetadas.getAndIncrement() == 0) {
                throw new RuntimeException("falha bcrypt");
            }
            return inv.callRealMethod();
        }).when(passwordEncoder).matches(anyString(), anyString());

        mockMvc.perform(post(CAMINHO_EXPORTACAO)
                .session(conta.sessao())
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("senha", SENHA_PADRAO))))
                .andExpect(status().is5xxServerError());

        org.mockito.Mockito.reset(passwordEncoder);
        AtomicInteger bcryptDepois = contadorBcrypt();

        // após exceção, tentativas restantes devem continuar disponíveis
        for (int i = 0; i < 4; i++) {
            postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                    .andExpect(status().isForbidden());
        }
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), conta.csrf(), conta.sessao())
                .andExpect(status().isTooManyRequests());
        assertThat(bcryptDepois.get()).isEqualTo(5);
    }

    @Test
    void usuariosDiferentesNaoInterferemNaContagemBcrypt() throws Exception {
        ContaTeste contaA = contaComAceite();
        ContaTeste contaB = contaComAceite();
        AtomicInteger bcryptA = new AtomicInteger();
        AtomicInteger bcryptB = new AtomicInteger();
        String hashA = hashDoUsuario(contaA.email());

        doAnswer(inv -> {
            String raw = inv.getArgument(0);
            String hash = inv.getArgument(1);
            if (hash.equals(hashA)) bcryptA.incrementAndGet();
            else bcryptB.incrementAndGet();
            return inv.callRealMethod();
        }).when(passwordEncoder).matches(anyString(), anyString());

        for (int i = 0; i < 5; i++) {
            postJson(CAMINHO_EXPORTACAO, Map.of("senha", "SenhaErrada1"), contaA.csrf(), contaA.sessao());
        }
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", SENHA_PADRAO), contaA.csrf(), contaA.sessao())
                .andExpect(status().isTooManyRequests());
        postJson(CAMINHO_EXPORTACAO, Map.of("senha", SENHA_PADRAO), contaB.csrf(), contaB.sessao())
                .andExpect(status().isOk());

        assertThat(bcryptA.get()).isEqualTo(5);
        assertThat(bcryptB.get()).isGreaterThanOrEqualTo(1);
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }

    private AtomicInteger contadorBcrypt() throws Exception {
        AtomicInteger contador = new AtomicInteger();
        doAnswer(inv -> {
            contador.incrementAndGet();
            return inv.callRealMethod();
        }).when(passwordEncoder).matches(anyString(), anyString());
        return contador;
    }

    private String hashDoUsuario(String email) {
        return jdbcTemplate.queryForObject("SELECT senha_hash FROM usuario WHERE email = ?", String.class, email);
    }
}
