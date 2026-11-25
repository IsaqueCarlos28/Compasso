package br.com.compasso.usuario.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

import org.springframework.stereotype.Component;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.LimiteExcedidoException;

/**
 * Limita tentativas de reautenticação sensível por usuário autenticado.
 * Independente do bloqueio de login: não altera tentativas_login/bloqueado_ate
 * do Usuario.
 *
 * <p>Reserva tentativas de forma atômica por usuário antes da comparação BCrypt,
 * evitando rajadas concorrentes acima do limite autorizado. Estado em memória,
 * compatível com instância única do MVP (D-014).</p>
 */
@Component
public class LimitadorReautenticacaoSensivel {

    public static final int MAXIMO_TENTATIVAS = 5;
    public static final Duration JANELA_BLOQUEIO = Duration.ofMinutes(15);
    static final int LIMITE_ENTRADAS_PADRAO = 10_000;

    private final ConcurrentHashMap<UUID, EstadoUsuario> estados = new ConcurrentHashMap<>();
    private final Object travaLimpeza = new Object();
    private final Clock clock;
    private final int limiteEntradas;
    private volatile java.util.function.BiConsumer<UUID, Object> ganchoAntesDeSincronizarReserva;

    @org.springframework.beans.factory.annotation.Autowired
    public LimitadorReautenticacaoSensivel(Clock clock) {
        this(clock, LIMITE_ENTRADAS_PADRAO);
    }

    LimitadorReautenticacaoSensivel(Clock clock, int limiteEntradas) {
        this.clock = clock;
        this.limiteEntradas = limiteEntradas;
    }

    /** Hook apenas para testes: permite coordenar corrida antes do monitor por estado. */
    void definirGanchoAntesDeSincronizarReserva(java.util.function.BiConsumer<UUID, Object> gancho) {
        this.ganchoAntesDeSincronizarReserva = gancho;
    }

    /**
     * Reserva uma tentativa antes da comparação BCrypt. Se o usuário estiver
     * bloqueado, saturado ou sem capacidade no limite, lança 429 sem permitir
     * a comparação de senha.
     */
    public Reserva reservarTentativa(UUID usuarioId) {
        while (true) {
            Instant agora = clock.instant();
            EstadoUsuario estado = estados.get(usuarioId);
            if (estado == null) {
                estado = obterOuCriarEstado(usuarioId, agora);
            }
            var gancho = ganchoAntesDeSincronizarReserva;
            if (gancho != null) {
                gancho.accept(usuarioId, estado);
            }
            synchronized (estado) {
                if (estados.get(usuarioId) != estado) {
                    continue;
                }
                Instant agoraReserva = clock.instant();
                limparEstado(estado, agoraReserva);

                if (estado.bloqueadoAte != null && estado.bloqueadoAte.isAfter(agoraReserva)) {
                    throw bloqueado(agoraReserva, estado.bloqueadoAte);
                }

                int tentativasContabilizadas = estado.falhas.size() + estado.reservas;
                if (tentativasContabilizadas >= MAXIMO_TENTATIVAS) {
                    if (estado.bloqueadoAte == null || !estado.bloqueadoAte.isAfter(agoraReserva)) {
                        estado.bloqueadoAte = agoraReserva.plus(JANELA_BLOQUEIO);
                    }
                    throw bloqueado(agoraReserva, estado.bloqueadoAte);
                }

                estado.reservas++;
                estado.ultimoAcesso = agoraReserva;
                return new Reserva(this, usuarioId, estado);
            }
        }
    }

    private EstadoUsuario obterOuCriarEstado(UUID usuarioId, Instant agora) {
        synchronized (travaLimpeza) {
            EstadoUsuario existente = estados.get(usuarioId);
            if (existente != null) {
                return existente;
            }
            if (estados.size() >= limiteEntradas) {
                limparExpirados(agora);
            }
            if (estados.size() >= limiteEntradas) {
                throw bloqueado(agora, agora.plus(JANELA_BLOQUEIO));
            }
            EstadoUsuario novo = new EstadoUsuario();
            EstadoUsuario anterior = estados.putIfAbsent(usuarioId, novo);
            return anterior != null ? anterior : novo;
        }
    }

    void confirmarSucesso(UUID usuarioId, EstadoUsuario estado) {
        synchronized (estado) {
            if (estado.reservas > 0) {
                estado.reservas--;
            }
            estado.falhas.clear();
            estado.bloqueadoAte = null;
            estado.ultimoAcesso = clock.instant();
        }
        removerSeVazio(usuarioId, estado);
    }

    void confirmarFalha(UUID usuarioId, EstadoUsuario estado) {
        LimiteExcedidoException bloqueio = null;
        synchronized (estado) {
            Instant agora = clock.instant();
            if (estado.reservas > 0) {
                estado.reservas--;
            }
            limparFalhasAntigas(estado, agora);
            estado.falhas.addLast(agora);
            estado.ultimoAcesso = agora;
            if (estado.falhas.size() >= MAXIMO_TENTATIVAS) {
                estado.bloqueadoAte = agora.plus(JANELA_BLOQUEIO);
                bloqueio = bloqueado(agora, estado.bloqueadoAte);
            }
        }
        if (bloqueio != null) {
            throw bloqueio;
        }
        removerSeVazio(usuarioId, estado);
    }

    void cancelarReserva(UUID usuarioId, EstadoUsuario estado) {
        synchronized (estado) {
            if (estado.reservas > 0) {
                estado.reservas--;
            }
            estado.ultimoAcesso = clock.instant();
        }
        removerSeVazio(usuarioId, estado);
    }

    int tentativasRegistradas(UUID usuarioId) {
        EstadoUsuario estado = estados.get(usuarioId);
        if (estado == null) {
            return 0;
        }
        synchronized (estado) {
            limparEstado(estado, clock.instant());
            return estado.falhas.size() + estado.reservas;
        }
    }

    int entradasRegistradas() {
        return estados.size();
    }

    public void limparParaTestes() {
        synchronized (travaLimpeza) {
            estados.clear();
        }
    }

    private void removerSeVazio(UUID usuarioId, EstadoUsuario estado) {
        synchronized (travaLimpeza) {
            synchronized (estado) {
                if (estados.get(usuarioId) == estado && estado.reservas == 0 && estado.falhas.isEmpty()
                        && (estado.bloqueadoAte == null || !estado.bloqueadoAte.isAfter(clock.instant()))) {
                    estados.remove(usuarioId, estado);
                }
            }
        }
    }

    private void limparExpirados(Instant agora) {
        estados.entrySet().removeIf(entrada -> {
            EstadoUsuario estado = entrada.getValue();
            synchronized (estado) {
                limparEstado(estado, agora);
                return estado.reservas == 0 && estado.falhas.isEmpty()
                        && (estado.bloqueadoAte == null || !estado.bloqueadoAte.isAfter(agora));
            }
        });
    }

    private void limparEstado(EstadoUsuario estado, Instant agora) {
        if (estado.bloqueadoAte != null && !estado.bloqueadoAte.isAfter(agora)) {
            estado.bloqueadoAte = null;
            estado.falhas.clear();
        }
        limparFalhasAntigas(estado, agora);
        if (estado.bloqueadoAte == null && estado.falhas.isEmpty() && estado.reservas == 0) {
            estado.ultimoAcesso = agora;
        }
    }

    private void limparFalhasAntigas(EstadoUsuario estado, Instant agora) {
        Instant limiteTentativas = agora.minus(JANELA_BLOQUEIO);
        while (!estado.falhas.isEmpty() && !estado.falhas.peekFirst().isAfter(limiteTentativas)) {
            estado.falhas.removeFirst();
        }
    }

    private LimiteExcedidoException bloqueado(Instant agora, Instant liberarEm) {
        return new LimiteExcedidoException(ErrorCodes.SENSITIVE_REAUTH_LOCKED,
                "Muitas tentativas de confirmação de senha. Tente novamente mais tarde.",
                Duration.between(agora, liberarEm));
    }

    private static final class EstadoUsuario {
        private final Deque<Instant> falhas = new ArrayDeque<>();
        private int reservas;
        private Instant bloqueadoAte;
        private Instant ultimoAcesso;
    }

    public static final class Reserva {
        private final LimitadorReautenticacaoSensivel limitador;
        private final UUID usuarioId;
        private final EstadoUsuario estado;
        private final AtomicBoolean concluida = new AtomicBoolean(false);

        private Reserva(LimitadorReautenticacaoSensivel limitador, UUID usuarioId, EstadoUsuario estado) {
            this.limitador = limitador;
            this.usuarioId = usuarioId;
            this.estado = estado;
        }

        public void confirmarSucesso() {
            if (concluida.compareAndSet(false, true)) {
                limitador.confirmarSucesso(usuarioId, estado);
            }
        }

        public void confirmarFalha() {
            if (concluida.compareAndSet(false, true)) {
                limitador.confirmarFalha(usuarioId, estado);
            }
        }

        public void cancelar() {
            if (concluida.compareAndSet(false, true)) {
                limitador.cancelarReserva(usuarioId, estado);
            }
        }
    }
}
