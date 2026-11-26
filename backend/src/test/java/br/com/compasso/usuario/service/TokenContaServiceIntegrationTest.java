package br.com.compasso.usuario.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.entity.TipoToken;
import br.com.compasso.usuario.repository.TokenContaRepository;

class TokenContaServiceIntegrationTest extends AbstractApiIntegrationTest {

    @Autowired
    private TokenContaService tokenContaService;

    @Autowired
    private TokenContaRepository tokenContaRepository;

    @MockitoBean
    private Clock clock;

    private final AtomicReference<Instant> agora = new AtomicReference<>();

    @BeforeEach
    void configurarClock() {
        agora.set(Instant.now());
        lenient().when(clock.instant()).thenAnswer(inv -> agora.get());
    }

    @Test
    void emitirGeraTokenAleatorioArmazenaApenasHashENaoTextoAberto() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        Instant antes = agora.get().truncatedTo(ChronoUnit.SECONDS);

        String token1 = tokenContaService.emitir(usuarioId, TipoToken.VERIFICACAO_EMAIL);
        String token2 = tokenContaService.emitir(usuarioId, TipoToken.VERIFICACAO_EMAIL);

        assertThat(token1).isNotBlank();
        assertThat(token2).isNotBlank();
        assertThat(token1).isNotEqualTo(token2);

        String hashEsperado = TokenContaService.hash(token1);
        assertThat(hashEsperado).isNotEqualTo(token1);

        Long countTextoAberto = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND token_hash = ?",
                Long.class, usuarioId, token1);
        assertThat(countTextoAberto).isZero();

        Long countHash = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND token_hash = ?",
                Long.class, usuarioId, TokenContaService.hash(token2));
        assertThat(countHash).isEqualTo(1);

        Instant expiraEm = jdbcTemplate.queryForObject(
                "SELECT expira_em FROM token_conta WHERE usuario_id = ? AND token_hash = ?",
                Instant.class, usuarioId, TokenContaService.hash(token2));
        assertThat(expiraEm).isAfter(antes.plusSeconds(3590));
        assertThat(expiraEm).isBefore(agora.get().plusSeconds(3700));
    }

    @Test
    void consumirTokenValidoMarcaUsoERejeitaSegundoConsumo() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        String token = tokenContaService.emitir(usuarioId, TipoToken.VERIFICACAO_EMAIL);

        UUID consumidoPor = tokenContaService.consumir(token, TipoToken.VERIFICACAO_EMAIL);
        assertThat(consumidoPor).isEqualTo(usuarioId);

        assertThatThrownBy(() -> tokenContaService.consumir(token, TipoToken.VERIFICACAO_EMAIL))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));

        Integer usados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM token_conta WHERE token_hash = ? AND usado_em IS NOT NULL",
                Integer.class, TokenContaService.hash(token));
        assertThat(usados).isEqualTo(1);
    }

    @Test
    void tokenExpiradoOuNoLimiteExatoEhRejeitado() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        Instant base = Instant.parse("2026-11-26T12:00:00Z").truncatedTo(ChronoUnit.MICROS);

        // Cenário 1: token já expirado no passado.
        agora.set(base);
        String tokenExpirado = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);
        jdbcTemplate.update("UPDATE token_conta SET expira_em = ? WHERE token_hash = ?",
                java.sql.Timestamp.from(base.minusSeconds(5)), TokenContaService.hash(tokenExpirado));

        assertThatThrownBy(() -> tokenContaService.consumir(tokenExpirado, TipoToken.RECUPERACAO_SENHA))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));

        // Cenário 2: fronteira exata - expiraEm == agora deve ser rejeitado (estaExpirado: !expiraEm.isAfter(agora)).
        Instant instanteExato = base.plusSeconds(120);
        agora.set(instanteExato);
        String tokenNoLimiteExato = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);
        String hashLimiteExato = TokenContaService.hash(tokenNoLimiteExato);
        jdbcTemplate.update("UPDATE token_conta SET expira_em = ? WHERE token_hash = ?",
                java.sql.Timestamp.from(instanteExato), hashLimiteExato);
        Instant expiraEmPersistido = jdbcTemplate.queryForObject(
                "SELECT expira_em FROM token_conta WHERE token_hash = ?",
                Instant.class, hashLimiteExato);
        assertThat(expiraEmPersistido).isEqualTo(instanteExato);

        assertThatThrownBy(() -> tokenContaService.consumir(tokenNoLimiteExato, TipoToken.RECUPERACAO_SENHA))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));
    }

    @Test
    void tokenInexistenteEhRejeitado() throws Exception {
        contaAutenticada();

        assertThatThrownBy(() -> tokenContaService.consumir("token-inexistente", TipoToken.VERIFICACAO_EMAIL))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));
    }

    @Test
    void consumirRetornaTitularProprietarioDoToken() throws Exception {
        UUID usuarioA = usuarioId(contaAutenticada());
        UUID usuarioB = usuarioId(contaAutenticada());
        String tokenA = tokenContaService.emitir(usuarioA, TipoToken.VERIFICACAO_EMAIL);

        // O consumo identifica o titular pelo hash/tipo do token; o chamador deve validar o contexto de uso.
        // A rejeição por divergência de titular no fluxo com usuário esperado é coberta por consumirAposBloqueioUsuario.
        UUID consumido = tokenContaService.consumir(tokenA, TipoToken.VERIFICACAO_EMAIL);
        assertThat(consumido).isEqualTo(usuarioA).isNotEqualTo(usuarioB);
    }

    @Test
    void invalidacaoPorNovoTokenETiposSeparados() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        String verificacaoAntigo = tokenContaService.emitir(usuarioId, TipoToken.VERIFICACAO_EMAIL);
        String recuperacao = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);
        String verificacaoNovo = tokenContaService.emitir(usuarioId, TipoToken.VERIFICACAO_EMAIL);

        // Token de verificação antigo foi invalidado
        assertThatThrownBy(() -> tokenContaService.consumir(verificacaoAntigo, TipoToken.VERIFICACAO_EMAIL))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));

        // Token de recuperação de tipo diferente permanece válido
        UUID usuarioRecuperacao = tokenContaService.consumir(recuperacao, TipoToken.RECUPERACAO_SENHA);
        assertThat(usuarioRecuperacao).isEqualTo(usuarioId);

        // Novo token de verificação permanece válido
        UUID usuarioVerificacao = tokenContaService.consumir(verificacaoNovo, TipoToken.VERIFICACAO_EMAIL);
        assertThat(usuarioVerificacao).isEqualTo(usuarioId);
    }

    @Test
    void consumoConcorrenteDoMesmoTokenPermiteApenasUmaVez() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        String token = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch pronto = new CountDownLatch(2);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger sucessos = new AtomicInteger();
        AtomicInteger conflitos = new AtomicInteger();

        try {
            Future<?> f1 = executor.submit(() -> tentarConsumo(token, pronto, largada, sucessos, conflitos));
            Future<?> f2 = executor.submit(() -> tentarConsumo(token, pronto, largada, sucessos, conflitos));

            assertThat(pronto.await(10, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            f1.get(20, TimeUnit.SECONDS);
            f2.get(20, TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }

        assertThat(sucessos.get()).isEqualTo(1);
        assertThat(conflitos.get()).isEqualTo(1);
        Integer usados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND tipo = ? AND usado_em IS NOT NULL",
                Integer.class, usuarioId, TipoToken.RECUPERACAO_SENHA.valorBanco());
        assertThat(usados).isEqualTo(1);
    }

    @Test
    void resolverEConsumirAposBloqueioUsuarioRevalidamToken() throws Exception {
        UUID usuarioId = usuarioId(contaAutenticada());
        String token = tokenContaService.emitir(usuarioId, TipoToken.RECUPERACAO_SENHA);

        UUID resolvido = tokenContaService.resolverUsuarioId(token, TipoToken.RECUPERACAO_SENHA);
        assertThat(resolvido).isEqualTo(usuarioId);

        UUID consumido = tokenContaService.consumirAposBloqueioUsuario(token, TipoToken.RECUPERACAO_SENHA, usuarioId);
        assertThat(consumido).isEqualTo(usuarioId);

        assertThatThrownBy(() -> tokenContaService.consumirAposBloqueioUsuario(token, TipoToken.RECUPERACAO_SENHA, usuarioId))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));
    }

    @Test
    void tokenDeTipoDiferenteOuUsuarioDivergenteNaoConfunde() throws Exception {
        UUID usuarioA = usuarioId(contaAutenticada());
        UUID usuarioB = usuarioId(contaAutenticada());
        String verificacao = tokenContaService.emitir(usuarioA, TipoToken.VERIFICACAO_EMAIL);

        assertThatThrownBy(() -> tokenContaService.consumir(verificacao, TipoToken.RECUPERACAO_SENHA))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));

        assertThatThrownBy(() -> tokenContaService.consumirAposBloqueioUsuario(
                verificacao, TipoToken.VERIFICACAO_EMAIL, usuarioB))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).code()).isEqualTo(ErrorCodes.TOKEN_INVALID_OR_EXPIRED));

        assertThat(tokenContaService.consumir(verificacao, TipoToken.VERIFICACAO_EMAIL)).isEqualTo(usuarioA);
    }

    private void tentarConsumo(String token, CountDownLatch pronto, CountDownLatch largada,
            AtomicInteger sucessos, AtomicInteger conflitos) {
        try {
            pronto.countDown();
            assertThat(largada.await(10, TimeUnit.SECONDS)).isTrue();
            tokenContaService.consumir(token, TipoToken.RECUPERACAO_SENHA);
            sucessos.incrementAndGet();
        } catch (ApiException ex) {
            if (ErrorCodes.TOKEN_INVALID_OR_EXPIRED.equals(ex.code())) {
                conflitos.incrementAndGet();
            } else {
                throw ex;
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new RuntimeException(ex);
        }
    }

    private UUID usuarioId(ContaTeste conta) {
        return jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?",
                UUID.class, conta.email());
    }
}
