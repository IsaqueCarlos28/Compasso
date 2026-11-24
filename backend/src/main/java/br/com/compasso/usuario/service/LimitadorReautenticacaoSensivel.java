package br.com.compasso.usuario.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.LimiteExcedidoException;

/**
 * Limita tentativas de reautenticação sensível (exportação/encerramento de conta)
 * por usuário autenticado. Independente do bloqueio de login: não altera
 * tentativas_login/bloqueado_ate do Usuario.
 *
 * <p>Estado em memória, compatível com instância única do MVP (D-014). A estrutura
 * é limitada para evitar crescimento ilimitado; em saturação, entradas expiradas
 * são limpas e, se necessário, novas chaves são recusadas de forma fail-closed.</p>
 */
@Component
public class LimitadorReautenticacaoSensivel {

    public static final int MAXIMO_TENTATIVAS = 5;
    public static final Duration JANELA_BLOQUEIO = Duration.ofMinutes(15);
    static final int LIMITE_ENTRADAS = 10_000;

    private final ConcurrentHashMap<UUID, Deque<Instant>> tentativas = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<UUID, Instant> bloqueiosAte = new ConcurrentHashMap<>();
    private final Object trava = new Object();
    private final Clock clock;

    public LimitadorReautenticacaoSensivel(Clock clock) {
        this.clock = clock;
    }

    /** Recusa a operação se houver bloqueio ativo para reautenticação sensível. */
    public void garantirNaoBloqueado(UUID usuarioId) {
        Instant agora = clock.instant();
        synchronized (trava) {
            Instant liberarEm = bloqueiosAte.get(usuarioId);
            if (liberarEm != null && liberarEm.isAfter(agora)) {
                throw bloqueado(agora, liberarEm);
            }
            if (liberarEm != null) {
                tentativas.remove(usuarioId);
                bloqueiosAte.remove(usuarioId);
                return;
            }
            limparTentativasAntigas(usuarioId, agora);
        }
    }

    /**
     * Registra falha de senha na reautenticação sensível. Ao atingir o limite,
     * inicia bloqueio temporário e lança 429.
     */
    public void registrarFalha(UUID usuarioId) {
        Instant agora = clock.instant();
        synchronized (trava) {
            Deque<Instant> marcos = tentativas.get(usuarioId);

            if (marcos == null && tentativas.size() >= LIMITE_ENTRADAS) {
                limparExpirados(agora);
            }
            if (marcos == null && tentativas.size() >= LIMITE_ENTRADAS) {
                throw new LimiteExcedidoException(ErrorCodes.SENSITIVE_REAUTH_LOCKED,
                        "Muitas tentativas de confirmação de senha. Tente novamente mais tarde.",
                        JANELA_BLOQUEIO);
            }
            if (marcos == null) {
                marcos = new ArrayDeque<>();
                tentativas.put(usuarioId, marcos);
            }

            Instant liberarEm = bloqueiosAte.get(usuarioId);
            if (liberarEm != null && liberarEm.isAfter(agora)) {
                throw bloqueado(agora, liberarEm);
            }
            if (liberarEm != null) {
                marcos.clear();
                bloqueiosAte.remove(usuarioId);
            }

            limparTentativasAntigas(usuarioId, agora);
            marcos = tentativas.computeIfAbsent(usuarioId, id -> new ArrayDeque<>());
            marcos.addLast(agora);
            if (marcos.size() >= MAXIMO_TENTATIVAS) {
                Instant novoBloqueioAte = agora.plus(JANELA_BLOQUEIO);
                bloqueiosAte.put(usuarioId, novoBloqueioAte);
                throw bloqueado(agora, novoBloqueioAte);
            }
        }
    }

    /** Limpa falhas após confirmação de senha bem-sucedida. */
    public void registrarSucesso(UUID usuarioId) {
        synchronized (trava) {
            tentativas.remove(usuarioId);
            bloqueiosAte.remove(usuarioId);
        }
    }

    int entradasRegistradas() {
        synchronized (trava) {
            return tentativas.size();
        }
    }

    int tentativasRegistradas(UUID usuarioId) {
        synchronized (trava) {
            Deque<Instant> marcos = tentativas.get(usuarioId);
            return marcos == null ? 0 : marcos.size();
        }
    }

    public void limparParaTestes() {
        synchronized (trava) {
            tentativas.clear();
            bloqueiosAte.clear();
        }
    }

    private void limparTentativasAntigas(UUID usuarioId, Instant agora) {
        Deque<Instant> marcos = tentativas.get(usuarioId);
        if (marcos == null) {
            return;
        }
        Instant limiteTentativas = agora.minus(JANELA_BLOQUEIO);
        while (!marcos.isEmpty() && !marcos.peekFirst().isAfter(limiteTentativas)) {
            marcos.removeFirst();
        }
        if (marcos.isEmpty()) {
            tentativas.remove(usuarioId);
        }
    }

    private void limparExpirados(Instant agora) {
        Instant limiteTentativas = agora.minus(JANELA_BLOQUEIO);
        tentativas.entrySet().removeIf(entrada -> {
            UUID usuarioId = entrada.getKey();
            Instant liberarEm = bloqueiosAte.get(usuarioId);
            if (liberarEm != null && liberarEm.isAfter(agora)) {
                return false;
            }
            if (liberarEm != null) {
                bloqueiosAte.remove(usuarioId);
                return true;
            }
            Deque<Instant> marcos = entrada.getValue();
            while (!marcos.isEmpty() && !marcos.peekFirst().isAfter(limiteTentativas)) {
                marcos.removeFirst();
            }
            return marcos.isEmpty();
        });
    }

    private LimiteExcedidoException bloqueado(Instant agora, Instant liberarEm) {
        return new LimiteExcedidoException(ErrorCodes.SENSITIVE_REAUTH_LOCKED,
                "Muitas tentativas de confirmação de senha. Tente novamente mais tarde.",
                Duration.between(agora, liberarEm));
    }
}
