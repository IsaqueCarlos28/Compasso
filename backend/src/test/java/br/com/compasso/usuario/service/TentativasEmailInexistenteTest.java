package br.com.compasso.usuario.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.LimiteExcedidoException;
import br.com.compasso.support.RelogioDeTeste;
import br.com.compasso.usuario.entity.Usuario;

class TentativasEmailInexistenteTest {

    private static final Instant INICIO = Instant.parse("2026-11-15T12:00:00Z");

    private final RelogioDeTeste relogio = new RelogioDeTeste(INICIO);
    private final TentativasEmailInexistente tentativas = new TentativasEmailInexistente();

    @Test
    void bloqueiaNoQuintoRegistroDeFalha() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("a@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("a@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class, excecao -> {
                    assertThat(excecao.code()).isEqualTo(ErrorCodes.ACCOUNT_LOCKED);
                    assertThat(excecao.segundosDeEspera()).isGreaterThan(0L);
                });
    }

    @Test
    void liberaNovamenteDepoisDaJanelaDeBloqueio() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("b@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("b@exemplo.test", relogio.instant()))
                .isInstanceOf(LimiteExcedidoException.class);

        relogio.avancar(Usuario.DURACAO_BLOQUEIO.plusSeconds(1));

        assertThatCode(() -> tentativas.registrarFalha("b@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();
    }

    @Test
    void removeEntradasExpiradasAoAtingirOLimiteDeMemoria() {
        preencherAteOLimite();

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);

        relogio.avancar(Usuario.DURACAO_BLOQUEIO.plusSeconds(1));

        assertThatCode(() -> tentativas.registrarFalha("novo@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();

        assertThat(tentativas.entradasRegistradas()).isEqualTo(1);
    }

    @Test
    void recusaNovasChavesSemCrescerQuandoOLimiteEstaCheioENadaExpirou() {
        preencherAteOLimite();

        assertThatThrownBy(() -> tentativas.registrarFalha("excedente@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class,
                        excecao -> assertThat(excecao.code()).isEqualTo(ErrorCodes.ACCOUNT_LOCKED));

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);
    }

    @Test
    void chavesJaRegistradasContinuamContandoMesmoComOMapaCheio() {
        preencherAteOLimite();

        assertThatCode(() -> tentativas.registrarFalha("email-0@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);
    }

    private void preencherAteOLimite() {
        for (int indice = 0; indice < TentativasEmailInexistente.LIMITE_ENTRADAS; indice++) {
            tentativas.registrarFalha("email-" + indice + "@exemplo.test", relogio.instant());
        }
    }
}
