package br.com.compasso.usuario.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.LimiteExcedidoException;
import br.com.compasso.usuario.entity.Usuario;

/**
 * Contabiliza falhas de login para e-mails sem conta, para que o bloqueio por
 * tentativas (RF01) tenha o mesmo comportamento de um e-mail existente e não
 * permita enumeração. Estado em memória é compatível com a instância única do
 * MVP (D-014).
 */
@Component
public class TentativasEmailInexistente {

    private static final Duration JANELA = Usuario.DURACAO_BLOQUEIO;
    private static final int LIMITE_ENTRADAS = 10_000;

    private final ConcurrentHashMap<String, Deque<Instant>> tentativas = new ConcurrentHashMap<>();

    public void registrarFalha(String email, Instant agora) {
        if (tentativas.size() >= LIMITE_ENTRADAS) {
            limparExpirados(agora);
        }

        Deque<Instant> marcos = tentativas.computeIfAbsent(email, chave -> new ArrayDeque<>());
        synchronized (marcos) {
            marcos.removeIf(momento -> !momento.plus(JANELA).isAfter(agora));
            marcos.addLast(agora);

            if (marcos.size() >= Usuario.MAXIMO_TENTATIVAS) {
                Instant liberaEm = marcos.peekFirst().plus(JANELA);
                throw new LimiteExcedidoException(ErrorCodes.ACCOUNT_LOCKED,
                        "Muitas tentativas de acesso. Tente novamente mais tarde.",
                        Duration.between(agora, liberaEm));
            }
        }
    }

    private void limparExpirados(Instant agora) {
        tentativas.entrySet().removeIf(entrada -> {
            Deque<Instant> marcos = entrada.getValue();
            synchronized (marcos) {
                marcos.removeIf(momento -> !momento.plus(JANELA).isAfter(agora));
                return marcos.isEmpty();
            }
        });
    }
}
