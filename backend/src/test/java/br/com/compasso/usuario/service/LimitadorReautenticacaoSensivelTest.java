package br.com.compasso.usuario.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.LimiteExcedidoException;

class LimitadorReautenticacaoSensivelTest {

    @Test
    void senhaCorretaLimpaFalhasAnteriores() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        for (int i = 0; i < 4; i++) {
            limitador.registrarFalha(usuarioId);
        }
        assertThat(limitador.tentativasRegistradas(usuarioId)).isEqualTo(4);

        limitador.registrarSucesso(usuarioId);

        assertThat(limitador.tentativasRegistradas(usuarioId)).isZero();
        limitador.garantirNaoBloqueado(usuarioId);
    }

    @Test
    void quintaFalhaBloqueiaELanca429ComRetryAfter() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        for (int i = 0; i < 4; i++) {
            limitador.registrarFalha(usuarioId);
        }

        assertThatThrownBy(() -> limitador.registrarFalha(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class)
                .satisfies(ex -> {
                    LimiteExcedidoException limite = (LimiteExcedidoException) ex;
                    assertThat(limite.code()).isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
                    assertThat(limite.segundosDeEspera()).isPositive();
                });

        assertThatThrownBy(() -> limitador.garantirNaoBloqueado(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class)
                .extracting(ex -> ((LimiteExcedidoException) ex).code())
                .isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
    }

    @Test
    void bloqueioExpiraAposJanela() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        for (int i = 0; i < 5; i++) {
            try {
                limitador.registrarFalha(usuarioId);
            } catch (LimiteExcedidoException ignorada) {
                // esperado na quinta
            }
        }

        assertThatThrownBy(() -> limitador.garantirNaoBloqueado(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class);

        clock.avancar(LimitadorReautenticacaoSensivel.JANELA_BLOQUEIO.plusSeconds(1));

        limitador.garantirNaoBloqueado(usuarioId);
        limitador.registrarSucesso(usuarioId);
    }

    @Test
    void concorrenciaNaoUltrapassaLimite() throws Exception {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();
        int threads = 20;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch pronto = new CountDownLatch(threads);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger bloqueios = new AtomicInteger();
        AtomicInteger falhasRegistradas = new AtomicInteger();

        try {
            var futures = new java.util.ArrayList<Future<?>>();
            for (int i = 0; i < threads; i++) {
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    largada.await(5, TimeUnit.SECONDS);
                    try {
                        limitador.registrarFalha(usuarioId);
                        falhasRegistradas.incrementAndGet();
                    } catch (LimiteExcedidoException ex) {
                        if (ErrorCodes.SENSITIVE_REAUTH_LOCKED.equals(ex.code())) {
                            bloqueios.incrementAndGet();
                        }
                    }
                    return null;
                }));
            }
            assertThat(pronto.await(5, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            for (Future<?> f : futures) {
                f.get(10, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }

        assertThat(falhasRegistradas.get() + bloqueios.get()).isEqualTo(threads);
        assertThat(falhasRegistradas.get()).isLessThan(LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS);
        assertThat(bloqueios.get()).isGreaterThan(0);
        assertThatThrownBy(() -> limitador.garantirNaoBloqueado(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class);
    }

    private static final class MutableClock extends Clock {
        private Instant atual = Instant.parse("2026-11-24T12:00:00Z");

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return atual;
        }

        void avancar(Duration duracao) {
            atual = atual.plus(duracao);
        }
    }
}
