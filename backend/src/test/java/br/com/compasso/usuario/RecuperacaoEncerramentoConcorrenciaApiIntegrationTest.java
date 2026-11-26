package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Connection;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.entity.TipoToken;
import br.com.compasso.usuario.service.TokenContaService;
import br.com.compasso.usuario.service.UsuarioService;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class RecuperacaoEncerramentoConcorrenciaApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";

    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private DataSource dataSource;
    @MockitoSpyBean
    private UsuarioService usuarioService;
    @MockitoSpyBean
    private TokenContaService tokenContaService;

    @AfterEach
    void resetSpies() {
        org.mockito.Mockito.reset(usuarioService, tokenContaService);
    }

    @Test
    void encerramentoVence_recoveryNaoAplicaParcialmenteNemReusaTokenSemDeadlock() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        Csrf csrfRec = csrf();

        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf(), null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());
        String novaSenha = "NovaSenha123";

        CountDownLatch encerramentoAdquiriuLock = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);
        CountDownLatch recoveryTentouLockUsuario = new CountDownLatch(1);
        AtomicBoolean coordenar = new AtomicBoolean(false);
        AtomicReference<Thread> threadEncerramento = new AtomicReference<>();
        AtomicInteger consumoAposBloqueioUsuario = new AtomicInteger();
        AtomicInteger consumoLegado = new AtomicInteger();
        String appEnc = "rf286-enc-h-" + usuarioId;
        String appRec = "rf286-enc-w-" + usuarioId;

        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (usuarioId.equals(id) && coordenar.get()) {
                if (Thread.currentThread().equals(threadEncerramento.get())) {
                    marcarApplicationName(appEnc);
                    Object resultado = inv.callRealMethod();
                    encerramentoAdquiriuLock.countDown();
                    await(liberarEncerramento);
                    return resultado;
                }
                marcarApplicationName(appRec);
                recoveryTentouLockUsuario.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        doAnswer(inv -> {
            consumoLegado.incrementAndGet();
            return inv.callRealMethod();
        }).when(tokenContaService).consumir(any(), any());
        doAnswer(inv -> {
            consumoAposBloqueioUsuario.incrementAndGet();
            return inv.callRealMethod();
        }).when(tokenContaService).consumirAposBloqueioUsuario(any(), any(), any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoRec = new AtomicReference<>();
            AtomicReference<Throwable> erroRec = new AtomicReference<>();

            coordenar.set(true);
            Future<?> fEnc = pool.submit(() -> {
                threadEncerramento.set(Thread.currentThread());
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoAdquiriuLock.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fRec = pool.submit(() -> {
                try {
                    resultadoRec.set(postJson("/api/v1/auth/password-recovery/confirm",
                            Map.of("token", token, "novaSenha", novaSenha), csrfRec, null).andReturn());
                } catch (Throwable t) {
                    erroRec.set(t);
                }
            });

            assertThat(recoveryTentouLockUsuario.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(appRec, appEnc);

            // Regressão de ordem: recovery não pode segurar lock de token enquanto aguarda lock de usuário.
            assertThat(consumoLegado.get()).isZero();
            assertThat(consumoAposBloqueioUsuario.get()).isZero();

            liberarEncerramento.countDown();

            fEnc.get(30, TimeUnit.SECONDS);
            fRec.get(30, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroRec.get() != null) throw new AssertionError("recovery falhou", erroRec.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoRec.get().getResponse().getStatus()).isEqualTo(409);

            Map<String, Object> bodyRec = objectMapper.readValue(resultadoRec.get().getResponse().getContentAsString(), Map.class);
            assertThat(bodyRec.get("code")).isEqualTo("TOKEN_INVALID_OR_EXPIRED");

            // Conta encerrada permanece encerrada, sem recuperação parcial.
            Boolean encerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
            assertThat(encerrada).isTrue();
            Integer tokens = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM token_conta WHERE usuario_id = ?", Integer.class, usuarioId);
            assertThat(tokens).isZero();

            // Token não reutilizável.
            postJson("/api/v1/auth/password-recovery/confirm",
                    Map.of("token", token, "novaSenha", novaSenha), csrfRec, null)
                    .andExpect(status().isConflict());

            // Sessão pré-encerramento inválida (efeito do encerramento).
            getJson("/api/v1/auth/me", conta.sessao()).andExpect(status().isUnauthorized());

            // Não deve autenticar com nova senha nem reativar conta.
            Csrf csrfLogin = csrf();
            postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", novaSenha), csrfLogin, null)
                    .andExpect(status().isUnauthorized());
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private void await(CountDownLatch latch) throws InterruptedException {
        if (!latch.await(60, TimeUnit.SECONDS)) {
            throw new AssertionError("timeout aguardando latch");
        }
    }

    private UUID usuarioIdPorEmail(String email) {
        return jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, email);
    }

    private void aguardarBloqueioRealUsuario(String appNameAguardando, String appNameBloqueador) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
        List<Map<String, Object>> bloqueados = List.of();
        while (System.nanoTime() < deadline) {
            bloqueados = jdbcTemplate.queryForList(
                    """
                    SELECT blocked.pid AS blocked_pid,
                           blocked.application_name AS blocked_app,
                           holder.pid AS holder_pid,
                           holder.application_name AS holder_app,
                           blocked.query AS blocked_query
                    FROM pg_stat_activity blocked
                    JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS holder_pid ON true
                    JOIN pg_stat_activity holder ON holder.pid = holder_pid
                    WHERE blocked.datname = current_database()
                      AND blocked.pid <> pg_backend_pid()
                      AND blocked.application_name = ?
                      AND holder.application_name = ?
                      AND blocked.wait_event_type = 'Lock'
                      AND cardinality(pg_blocking_pids(blocked.pid)) > 0
                      AND EXISTS (
                          SELECT 1
                          FROM pg_locks l
                          JOIN pg_class c ON c.oid = l.relation
                          WHERE l.pid = holder.pid
                            AND l.granted
                            AND c.relname = 'usuario'
                      )
                    """,
                    appNameAguardando, appNameBloqueador);
            if (!bloqueados.isEmpty()) {
                return;
            }
            try {
                TimeUnit.MILLISECONDS.sleep(50);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new AssertionError("interrompido aguardando bloqueio real no PostgreSQL", e);
            }
        }
        List<Map<String, Object>> snapshot = jdbcTemplate.queryForList(
                "SELECT pid, application_name, state, wait_event_type, pg_blocking_pids(pid)::text AS blockers, query " +
                "FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()");
        throw new AssertionError("Timeout aguardando bloqueio real no PostgreSQL para " + appNameAguardando
                + " bloqueado por " + appNameBloqueador + ". Snapshot=" + snapshot + " ultimoResultado=" + bloqueados);
    }

    private void marcarApplicationName(String appName) {
        Connection conexao = DataSourceUtils.getConnection(dataSource);
        try (Statement stmt = conexao.createStatement()) {
            stmt.execute("SET LOCAL application_name = '" + appName + "'");
        } catch (Exception e) {
            throw new RuntimeException("Falha ao marcar application_name para observação de bloqueio", e);
        }
    }
}
