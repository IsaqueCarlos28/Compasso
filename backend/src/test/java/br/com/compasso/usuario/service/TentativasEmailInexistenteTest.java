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
                    assertThat(excecao.segundosDeEspera()).isEqualTo(900L);
                });

        assertThat(tentativas.timestampsRegistrados("a@exemplo.test")).isEqualTo(Usuario.MAXIMO_TENTATIVAS);
    }

    @Test
    void sextaTentativaDuranteBloqueioNaoAdicionaNovoTimestamp() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("a@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("a@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class, excecao -> {
                    assertThat(excecao.code()).isEqualTo(ErrorCodes.ACCOUNT_LOCKED);
                });

        assertThatThrownBy(() -> tentativas.registrarFalha("a@exemplo.test", relogio.instant()))
                .isInstanceOf(LimiteExcedidoException.class);

        assertThat(tentativas.timestampsRegistrados("a@exemplo.test")).isEqualTo(Usuario.MAXIMO_TENTATIVAS);
    }

    @Test
    void tentativasDuranteBloqueioMantemFilaEAlcanciamQuantidadeDeTimestamps() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("b@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("b@exemplo.test", relogio.instant()))
                .isInstanceOf(LimiteExcedidoException.class);

        for (int tentativa = 0; tentativa < 100; tentativa++) {
            assertThatThrownBy(() -> tentativas.registrarFalha("b@exemplo.test", relogio.instant()))
                    .isInstanceOf(LimiteExcedidoException.class);
        }

        assertThat(tentativas.timestampsRegistrados("b@exemplo.test")).isEqualTo(Usuario.MAXIMO_TENTATIVAS);
    }

    @Test
    void bloqueioCalculaTempoRestanteAPartirDaTentativaMaisAntiga() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("c@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("c@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class, excecao -> {
                    assertThat(excecao.segundosDeEspera()).isEqualTo(900L);
                });

        relogio.avancar(Duration.ofMinutes(10));

        assertThatThrownBy(() -> tentativas.registrarFalha("c@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class, excecao -> {
                    assertThat(excecao.segundosDeEspera()).isEqualTo(300L);
                });
    }

    @Test
    void liberaNovamenteDepoisDaJanelaDeBloqueio() {
        for (int falha = 1; falha < Usuario.MAXIMO_TENTATIVAS; falha++) {
            tentativas.registrarFalha("d@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("d@exemplo.test", relogio.instant()))
                .isInstanceOf(LimiteExcedidoException.class);

        relogio.avancar(Usuario.DURACAO_BLOQUEIO.plusSeconds(1));

        assertThatCode(() -> tentativas.registrarFalha("d@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();
    }

    @Test
    void removeEntradasExpiradasAoAtingirOLimiteDeMemoria() {
        for (int indice = 0; indice < TentativasEmailInexistente.LIMITE_ENTRADAS; indice++) {
            tentativas.registrarFalha("email-" + indice + "@exemplo.test", relogio.instant());
        }

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);

        relogio.avancar(Usuario.DURACAO_BLOQUEIO.plusSeconds(1));

        assertThatCode(() -> tentativas.registrarFalha("novo@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();

        assertThat(tentativas.entradasRegistradas()).isEqualTo(1);
    }

    @Test
    void recusaNovasChavesSemCrescerQuandoOLimiteEstaCheioENadaExpirou() {
        for (int indice = 0; indice < TentativasEmailInexistente.LIMITE_ENTRADAS; indice++) {
            tentativas.registrarFalha("email-" + indice + "@exemplo.test", relogio.instant());
        }

        assertThatThrownBy(() -> tentativas.registrarFalha("excedente@exemplo.test", relogio.instant()))
                .isInstanceOfSatisfying(LimiteExcedidoException.class,
                        excecao -> assertThat(excecao.code()).isEqualTo(ErrorCodes.ACCOUNT_LOCKED));

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);
    }

    @Test
    void chavesJaRegistradasContinuamContandoMesmoComOMapaCheio() {
        for (int indice = 0; indice < TentativasEmailInexistente.LIMITE_ENTRADAS; indice++) {
            tentativas.registrarFalha("email-" + indice + "@exemplo.test", relogio.instant());
        }

        assertThatCode(() -> tentativas.registrarFalha("email-0@exemplo.test", relogio.instant()))
                .doesNotThrowAnyException();

        assertThat(tentativas.entradasRegistradas()).isEqualTo(TentativasEmailInexistente.LIMITE_ENTRADAS);
    }
}
