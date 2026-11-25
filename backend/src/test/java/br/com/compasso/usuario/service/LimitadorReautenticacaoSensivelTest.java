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

    @Test
    void referenciaAntigaNaoConsegueReservarAposRemocaoDoMapa() throws Exception {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock);
        UUID usuarioId = UUID.randomUUID();

        LimitadorReautenticacaoSensivel.Reserva reservaOriginal = limitador.reservarTentativa(usuarioId);
        Object estadoAntigo = extrairEstado(limitador, usuarioId);
        @SuppressWarnings("unchecked")
        var estados = (java.util.concurrent.ConcurrentHashMap<UUID, Object>) extrairCampo(limitador, "estados");

        CountDownLatch t1ObteveReferenciaAntiga = new CountDownLatch(1);
        CountDownLatch liberarT1 = new CountDownLatch(1);
        AtomicInteger reservasNoEstadoAntigoObservadas = new AtomicInteger();
        java.util.concurrent.atomic.AtomicReference<Object> estadoVistoPorT1 = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<LimitadorReautenticacaoSensivel.Reserva> reservaT1 = new java.util.concurrent.atomic.AtomicReference<>();
        java.util.concurrent.atomic.AtomicReference<Throwable> erroT1 = new java.util.concurrent.atomic.AtomicReference<>();
        Thread threadPrincipal = Thread.currentThread();

        limitador.definirGanchoAntesDeSincronizarReserva((id, estado) -> {
            if (!usuarioId.equals(id)) {
                return;
            }
            if (Thread.currentThread() == threadPrincipal) {
                return;
            }
            if (estado == estadoAntigo) {
                estadoVistoPorT1.set(estado);
                t1ObteveReferenciaAntiga.countDown();
                try {
                    assertThat(liberarT1.await(10, TimeUnit.SECONDS))
                            .as("T1 deveria ser liberada após remoção legítima")
                            .isTrue();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new RuntimeException(e);
                }
            }
        });

        ExecutorService executor = Executors.newSingleThreadExecutor();
        try {
            Future<?> fT1 = executor.submit(() -> {
                try {
                    LimitadorReautenticacaoSensivel.Reserva reserva = limitador.reservarTentativa(usuarioId);
                    reservaT1.set(reserva);
                    reserva.confirmarFalha();
                } catch (Throwable t) {
                    erroT1.set(t);
                }
            });

            assertThat(t1ObteveReferenciaAntiga.await(10, TimeUnit.SECONDS))
                    .as("T1 deve obter referência antiga antes do monitor")
                    .isTrue();
            assertThat(estadoVistoPorT1.get()).isSameAs(estadoAntigo);
            assertThat(estados.get(usuarioId)).isSameAs(estadoAntigo);

            // Remoção legítima pelo fluxo real: concluir reserva anterior deixa o estado vazio.
            reservaOriginal.confirmarSucesso();

            assertThat(estados.get(usuarioId))
                    .as("remoção legítima deve ter ocorrido antes de liberar T1")
                    .isNotSameAs(estadoAntigo);
            assertThat(estados.containsKey(usuarioId)).isFalse();
            assertThat(reservasDoEstado(estadoAntigo)).isZero();
            assertThat(falhasDoEstado(estadoAntigo)).isZero();

            liberarT1.countDown();
            fT1.get(10, TimeUnit.SECONDS);

            assertThat(erroT1.get()).as("T1 não deve falhar").isNull();
            assertThat(reservaT1.get()).as("T1 deve ter obtido reserva no estado vigente").isNotNull();

            Object estadoVigente = estados.get(usuarioId);
            assertThat(estadoVigente).as("T1 deve ter reavaliado e usado estado vigente").isNotNull();
            assertThat(estadoVigente).isNotSameAs(estadoAntigo);

            // A referência antiga não recebeu reserva após ficar stale/removida.
            assertThat(reservasDoEstado(estadoAntigo)).isZero();
            assertThat(falhasDoEstado(estadoAntigo)).isZero();

            Object estadoDaReservaT1 = extrairCampo(reservaT1.get(), "estado");
            assertThat(estadoDaReservaT1).isSameAs(estadoVigente);
            assertThat(estadoDaReservaT1).isNotSameAs(estadoAntigo);

            int tentativasVigente = limitador.tentativasRegistradas(usuarioId);
            assertThat(tentativasVigente).isBetween(0, LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS);
            assertThat(falhasDoEstado(estadoVigente)).isLessThanOrEqualTo(LimitadorReautenticacaoSensivel.MAXIMO_TENTATIVAS);

            long estadosParaUsuario = estados.entrySet().stream().filter(e -> e.getKey().equals(usuarioId)).count();
            assertThat(estadosParaUsuario).isLessThanOrEqualTo(1);
        } finally {
            liberarT1.countDown();
            limitador.definirGanchoAntesDeSincronizarReserva(null);
            executor.shutdownNow();
            assertThat(executor.awaitTermination(10, TimeUnit.SECONDS)).isTrue();
        }
    }

    @Test
    void limpezaDeExpiradosLiberaCapacidade() {
        MutableClock clock = new MutableClock();
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock, 2);
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        UUID u3 = UUID.randomUUID();

        var r1 = limitador.reservarTentativa(u1); r1.confirmarFalha();
        var r2 = limitador.reservarTentativa(u2); r2.confirmarFalha();
        assertThatThrownBy(() -> limitador.reservarTentativa(u3))
                .isInstanceOf(LimiteExcedidoException.class);

        clock.avancar(LimitadorReautenticacaoSensivel.JANELA_BLOQUEIO.plusSeconds(1));
        var r3 = limitador.reservarTentativa(u3);
        r3.confirmarSucesso();
        assertThat(limitador.entradasRegistradas()).isLessThanOrEqualTo(2);
    }

    @Test
    void capacidadeGlobalNaoUltrapassaLimiteSobConcorrencia() throws Exception {
        MutableClock clock = new MutableClock();
        int limite = 50;
        int totalUsuarios = 120;
        LimitadorReautenticacaoSensivel limitador = new LimitadorReautenticacaoSensivel(clock, limite);
        ExecutorService executor = Executors.newFixedThreadPool(totalUsuarios);
        CountDownLatch pronto = new CountDownLatch(totalUsuarios);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger admitidos = new AtomicInteger();
        AtomicInteger recusados = new AtomicInteger();
        AtomicInteger recusasFailClosed = new AtomicInteger();
        java.util.concurrent.ConcurrentLinkedQueue<UUID> usuariosAdmitidos = new java.util.concurrent.ConcurrentLinkedQueue<>();
        java.util.concurrent.ConcurrentLinkedQueue<UUID> usuariosRecusados = new java.util.concurrent.ConcurrentLinkedQueue<>();

        try {
            var futures = new java.util.ArrayList<Future<?>>();
            for (int i = 0; i < totalUsuarios; i++) {
                final int idx = i;
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    assertThat(largada.await(10, TimeUnit.SECONDS)).isTrue();
                    UUID usuarioId = UUID.nameUUIDFromBytes(("capacidade-global-" + idx).getBytes());
                    try {
                        var reserva = limitador.reservarTentativa(usuarioId);
                        admitidos.incrementAndGet();
                        usuariosAdmitidos.add(usuarioId);
                        reserva.confirmarFalha();
                    } catch (LimiteExcedidoException ex) {
                        recusados.incrementAndGet();
                        usuariosRecusados.add(usuarioId);
                        if (ErrorCodes.SENSITIVE_REAUTH_LOCKED.equals(ex.code())) {
                            recusasFailClosed.incrementAndGet();
                        }
                    }
                    return null;
                }));
            }
            assertThat(pronto.await(10, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            for (Future<?> f : futures) {
                f.get(30, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
            assertThat(executor.awaitTermination(10, TimeUnit.SECONDS)).isTrue();
        }

        assertThat(admitidos.get()).isEqualTo(limite);
        assertThat(recusados.get()).isEqualTo(totalUsuarios - limite);
        assertThat(recusasFailClosed.get()).isEqualTo(totalUsuarios - limite);
        assertThat(admitidos.get() + recusados.get()).isEqualTo(totalUsuarios);

        assertThat(limitador.entradasRegistradas()).isEqualTo(limite);
        @SuppressWarnings("unchecked")
        var estados = (java.util.concurrent.ConcurrentHashMap<UUID, Object>) extrairCampo(limitador, "estados");
        assertThat(estados).hasSize(limite);

        assertThat(usuariosAdmitidos).hasSize(limite);
        assertThat(usuariosRecusados).hasSize(totalUsuarios - limite);
        assertThat(usuariosAdmitidos).doesNotHaveDuplicates();
        assertThat(usuariosRecusados).doesNotHaveDuplicates();

        java.util.Set<UUID> todos = new java.util.HashSet<>();
        todos.addAll(usuariosAdmitidos);
        todos.addAll(usuariosRecusados);
        assertThat(todos).hasSize(totalUsuarios);

        for (UUID usuarioId : usuariosAdmitidos) {
            assertThat(estados.containsKey(usuarioId)).as("admitido deve ter estado").isTrue();
        }
        for (UUID usuarioId : usuariosRecusados) {
            assertThat(estados.containsKey(usuarioId)).as("recusado não deve criar estado").isFalse();
        }

        // Todos os admitidos reservaram normalmente na rajada (reserva obtida antes de confirmarFalha).
        assertThat(limitador.entradasRegistradas()).isEqualTo(limite);
    }

    private static Object extrairEstado(LimitadorReautenticacaoSensivel limitador, UUID usuarioId) throws Exception {
        var estados = (java.util.concurrent.ConcurrentHashMap<?, ?>) extrairCampo(limitador, "estados");
        return estados.get(usuarioId);
    }

    private static int reservasDoEstado(Object estado) throws Exception {
        return (int) extrairCampo(estado, "reservas");
    }

    private static int falhasDoEstado(Object estado) throws Exception {
        var falhas = (java.util.Deque<?>) extrairCampo(estado, "falhas");
        return falhas.size();
    }

    private static Object extrairCampo(Object alvo, String nome) throws Exception {
        var campo = alvo.getClass().getDeclaredField(nome);
        campo.setAccessible(true);
        return campo.get(alvo);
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
