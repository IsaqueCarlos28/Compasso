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
        AtomicInteger bcrypt = new AtomicInteger();

        for (int i = 0; i < 4; i++) {
            var r = limitador.reservarTentativa(usuarioId);
            bcrypt.incrementAndGet();
            r.confirmarFalha();
        }
        assertThat(limitador.tentativasRegistradas(usuarioId)).isEqualTo(4);

        var sucesso = limitador.reservarTentativa(usuarioId);
        bcrypt.incrementAndGet();
        sucesso.confirmarSucesso();

        assertThat(limitador.tentativasRegistradas(usuarioId)).isZero();
        assertThat(bcrypt.get()).isEqualTo(5);
        limitador.reservarTentativa(usuarioId).cancelar();
    }

    @Test
    void quintaTentativaAutorizadaProduzBloqueio() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();
        AtomicInteger bcrypt = new AtomicInteger();

        for (int i = 0; i < 4; i++) {
            var r = limitador.reservarTentativa(usuarioId);
            bcrypt.incrementAndGet();
            r.confirmarFalha();
        }

        var quinta = limitador.reservarTentativa(usuarioId);
        bcrypt.incrementAndGet();
        assertThatThrownBy(quinta::confirmarFalha)
                .isInstanceOf(LimiteExcedidoException.class)
                .satisfies(ex -> {
                    LimiteExcedidoException limite = (LimiteExcedidoException) ex;
                    assertThat(limite.code()).isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
                    assertThat(limite.segundosDeEspera()).isPositive();
                });

        assertThat(bcrypt.get()).isEqualTo(5);
        assertThatThrownBy(() -> limitador.reservarTentativa(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class)
                .extracting(ex -> ((LimiteExcedidoException) ex).code())
                .isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
    }

    @Test
    void tentativaDuranteBloqueioNaoExecutaBcrypt() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();
        AtomicInteger bcrypt = new AtomicInteger();

        for (int i = 0; i < 4; i++) {
            var r = limitador.reservarTentativa(usuarioId);
            bcrypt.incrementAndGet();
            r.confirmarFalha();
        }
        var quinta = limitador.reservarTentativa(usuarioId);
        bcrypt.incrementAndGet();
        assertThatThrownBy(quinta::confirmarFalha).isInstanceOf(LimiteExcedidoException.class);

        int antes = bcrypt.get();
        for (int i = 0; i < 10; i++) {
            assertThatThrownBy(() -> {
                var reserva = limitador.reservarTentativa(usuarioId);
                bcrypt.incrementAndGet(); // não deve executar
                reserva.cancelar();
            }).isInstanceOf(LimiteExcedidoException.class);
        }

        assertThat(bcrypt.get()).isEqualTo(antes);
    }

    @Test
    void rajadaConcorrenteNaoExecutaMaisBcryptQueReservasAutorizadas() throws Exception {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();
        int threads = 20;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch pronto = new CountDownLatch(threads);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger bcryptExecutado = new AtomicInteger();
        AtomicInteger bloqueiosSemBcrypt = new AtomicInteger();
        AtomicInteger falhasConfirmadas = new AtomicInteger();

        try {
            var futures = new java.util.ArrayList<Future<?>>();
            for (int i = 0; i < threads; i++) {
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    assertThat(largada.await(5, TimeUnit.SECONDS)).isTrue();
                    LimitadorReautenticacaoSensivel.Reserva reserva;
                    try {
                        reserva = limitador.reservarTentativa(usuarioId);
                    } catch (LimiteExcedidoException ex) {
                        bloqueiosSemBcrypt.incrementAndGet();
                        return null;
                    }
                    try {
                        bcryptExecutado.incrementAndGet();
                        try {
                            reserva.confirmarFalha();
                            falhasConfirmadas.incrementAndGet();
                        } catch (LimiteExcedidoException ex) {
                            // quinta falha: BCrypt já executado, bloqueio esperado
                        }
                    } catch (RuntimeException ex) {
                        reserva.cancelar();
                        throw ex;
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

        assertThat(bcryptExecutado.get()).isLessThanOrEqualTo(LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS);
        assertThat(bcryptExecutado.get()).isGreaterThan(0);
        assertThat(bcryptExecutado.get() + bloqueiosSemBcrypt.get()).isEqualTo(threads);
        assertThat(falhasConfirmadas.get() + bloqueiosSemBcrypt.get() + (bcryptExecutado.get() - falhasConfirmadas.get())).isEqualTo(threads);
        assertThatThrownBy(() -> limitador.reservarTentativa(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class);
    }

    @Test
    void usuariosDiferentesNaoBloqueiamUnsAosOutros() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioA = UUID.randomUUID();
        UUID usuarioB = UUID.randomUUID();

        for (int i = 0; i < 4; i++) {
            var r = limitador.reservarTentativa(usuarioA);
            r.confirmarFalha();
        }
        var quinta = limitador.reservarTentativa(usuarioA);
        assertThatThrownBy(quinta::confirmarFalha).isInstanceOf(LimiteExcedidoException.class);

        assertThatThrownBy(() -> limitador.reservarTentativa(usuarioA))
                .isInstanceOf(LimiteExcedidoException.class);

        var reservaB = limitador.reservarTentativa(usuarioB);
        reservaB.confirmarSucesso();
        assertThat(limitador.tentativasRegistradas(usuarioB)).isZero();
    }

    @Test
    void falhaInesperadaDuranteComparacaoNaoDeixaReservaOcupada() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        var reserva = limitador.reservarTentativa(usuarioId);
        reserva.cancelar();

        assertThat(limitador.tentativasRegistradas(usuarioId)).isZero();
        for (int i = 0; i < LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS; i++) {
            var r = limitador.reservarTentativa(usuarioId);
            if (i == LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS - 1) {
                assertThatThrownBy(r::confirmarFalha).isInstanceOf(LimiteExcedidoException.class);
            } else {
                r.confirmarFalha();
            }
        }
        assertThatThrownBy(() -> limitador.reservarTentativa(usuarioId))
                .isInstanceOf(LimiteExcedidoException.class);
    }

    @Test
    void expiracaoELimpezaContinuamFuncionando() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        for (int i = 0; i < 4; i++) {
            var r = limitador.reservarTentativa(usuarioId);
            r.confirmarFalha();
        }
        var quinta = limitador.reservarTentativa(usuarioId);
        assertThatThrownBy(quinta::confirmarFalha).isInstanceOf(LimiteExcedidoException.class);

        clock.avancar(LimitadorReautenticacaoSensivel.JANELA_BLOQUEIO.plusSeconds(1));

        var aposJanela = limitador.reservarTentativa(usuarioId);
        aposJanela.confirmarSucesso();
        assertThat(limitador.tentativasRegistradas(usuarioId)).isZero();
    }

    @Test
    void saturacaoPermaneceFailClosed() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);

        for (int i = 0; i < 10_000; i++) {
            UUID usuarioId = UUID.nameUUIDFromBytes(("usuario-" + i).getBytes());
            var r = limitador.reservarTentativa(usuarioId);
            r.confirmarFalha();
        }

        UUID novoUsuario = UUID.nameUUIDFromBytes("usuario-novo".getBytes());
        assertThatThrownBy(() -> limitador.reservarTentativa(novoUsuario))
                .isInstanceOf(LimiteExcedidoException.class)
                .extracting(ex -> ((LimiteExcedidoException) ex).code())
                .isEqualTo(ErrorCodes.SENSITIVE_REAUTH_LOCKED);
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
