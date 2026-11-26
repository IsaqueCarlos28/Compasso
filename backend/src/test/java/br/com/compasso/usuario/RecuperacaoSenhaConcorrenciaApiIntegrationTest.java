package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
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
import java.util.concurrent.atomic.AtomicReference;

import javax.sql.DataSource;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.UsuarioService;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class RecuperacaoSenhaConcorrenciaApiIntegrationTest extends AbstractApiIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private DataSource dataSource;
    @MockitoSpyBean
    private UsuarioService usuarioService;
    @MockitoSpyBean
    private SessionRegistry sessionRegistry;

    @AfterEach
    void resetSpies() {
        org.mockito.Mockito.reset(usuarioService, sessionRegistry);
    }

    @Test
    void recuperacaoConcluiPrimeiro_loginComSenhaAntigaNaoSobreviveENovaFunciona() throws Exception {
        Csrf csrf = csrf();
        ContaTeste conta = contaAutenticada();
        Csrf csrfLogin = csrf();
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        String novaSenha = "NovaSenha123";

        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());

        CountDownLatch recoveryAdquiriuLock = new CountDownLatch(1);
        CountDownLatch liberarRecovery = new CountDownLatch(1);
        CountDownLatch loginTentouLock = new CountDownLatch(1);
        AtomicBoolean coordenarRecovery = new AtomicBoolean(false);
        AtomicReference<Thread> threadRecovery = new AtomicReference<>();
        String appRecovery = "rf286-rec-h-" + usuarioId;
        String appLoginWait = "rf286-rec-w-" + usuarioId;

        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (usuarioId.equals(id) && coordenarRecovery.get()) {
                if (Thread.currentThread().equals(threadRecovery.get())) {
                    marcarApplicationNameParaBloqueio(appRecovery);
                    Object resultado = inv.callRealMethod();
                    recoveryAdquiriuLock.countDown();
                    await(liberarRecovery);
                    return resultado;
                }
                marcarApplicationNameParaBloqueio(appLoginWait);
                loginTentouLock.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoRecovery = new AtomicReference<>();
            AtomicReference<Throwable> erroRecovery = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoLogin = new AtomicReference<>();
            AtomicReference<Throwable> erroLogin = new AtomicReference<>();

            coordenarRecovery.set(true);
            Future<?> fRecovery = pool.submit(() -> {
                threadRecovery.set(Thread.currentThread());
                try {
                    resultadoRecovery.set(postJson("/api/v1/auth/password-recovery/confirm",
                            Map.of("token", token, "novaSenha", novaSenha), csrf, null).andReturn());
                } catch (Throwable t) {
                    erroRecovery.set(t);
                }
            });

            assertThat(recoveryAdquiriuLock.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fLogin = pool.submit(() -> {
                try {
                    resultadoLogin.set(postJson(CAMINHO_LOGIN,
                            Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn());
                } catch (Throwable t) {
                    erroLogin.set(t);
                }
            });

            assertThat(loginTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(appLoginWait, appRecovery);
            liberarRecovery.countDown();
            fRecovery.get(20, TimeUnit.SECONDS);
            fLogin.get(20, TimeUnit.SECONDS);

            if (erroRecovery.get() != null) throw new AssertionError("recovery falhou", erroRecovery.get());
            if (erroLogin.get() != null) throw new AssertionError("login falhou", erroLogin.get());

            assertThat(resultadoRecovery.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoLogin.get().getResponse().getStatus()).isEqualTo(401);

            MockHttpSession sessaoLogin = (MockHttpSession) resultadoLogin.get().getRequest().getSession(false);
            if (sessaoLogin != null) {
                getJson("/api/v1/auth/me", sessaoLogin).andExpect(status().isUnauthorized());
            }

            postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", novaSenha), csrfLogin, null)
                    .andExpect(status().isNoContent());
            getJson("/api/v1/auth/me", conta.sessao()).andExpect(status().isUnauthorized());
        } finally {
            liberarRecovery.countDown();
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
            try { TimeUnit.MILLISECONDS.sleep(50); } catch (InterruptedException e) {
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

    @Test
    void loginConcluiPrimeiro_recuperacaoPosteriorInvalidaSessaoCriada() throws Exception {
        Csrf csrf = csrf();
        ContaTeste conta = contaAutenticada();
        Csrf csrfLogin = csrf();
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        String novaSenha = "NovaSenha123";

        postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf, null)
                .andExpect(status().isAccepted());
        String token = tokenDeRecuperacao(conta.email());

        CountDownLatch loginAdquiriuLock = new CountDownLatch(1);
        CountDownLatch liberarLogin = new CountDownLatch(1);
        CountDownLatch recoveryTentouLock = new CountDownLatch(1);
        AtomicBoolean coordenarLogin = new AtomicBoolean(false);
        AtomicReference<Thread> threadLogin = new AtomicReference<>();
        String appLogin = "rf286-log-h-" + usuarioId;
        String appRecoveryWait = "rf286-log-w-" + usuarioId;

        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (usuarioId.equals(id) && coordenarLogin.get()) {
                if (Thread.currentThread().equals(threadLogin.get())) {
                    marcarApplicationNameParaBloqueio(appLogin);
                    Object resultado = inv.callRealMethod();
                    loginAdquiriuLock.countDown();
                    await(liberarLogin);
                    return resultado;
                }
                marcarApplicationNameParaBloqueio(appRecoveryWait);
                recoveryTentouLock.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoLogin = new AtomicReference<>();
            AtomicReference<Throwable> erroLogin = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoRecovery = new AtomicReference<>();
            AtomicReference<Throwable> erroRecovery = new AtomicReference<>();

            coordenarLogin.set(true);
            Future<?> fLogin = pool.submit(() -> {
                threadLogin.set(Thread.currentThread());
                try {
                    resultadoLogin.set(postJson(CAMINHO_LOGIN,
                            Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn());
                } catch (Throwable t) {
                    erroLogin.set(t);
                }
            });

            assertThat(loginAdquiriuLock.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fRecovery = pool.submit(() -> {
                try {
                    resultadoRecovery.set(postJson("/api/v1/auth/password-recovery/confirm",
                            Map.of("token", token, "novaSenha", novaSenha), csrf, null).andReturn());
                } catch (Throwable t) {
                    erroRecovery.set(t);
                }
            });

            assertThat(recoveryTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(appRecoveryWait, appLogin);
            liberarLogin.countDown();
            fLogin.get(20, TimeUnit.SECONDS);
            fRecovery.get(20, TimeUnit.SECONDS);

            if (erroLogin.get() != null) throw new AssertionError("login falhou", erroLogin.get());
            if (erroRecovery.get() != null) throw new AssertionError("recovery falhou", erroRecovery.get());

            assertThat(resultadoLogin.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoRecovery.get().getResponse().getStatus()).isEqualTo(204);

            MockHttpSession sessaoLogin = (MockHttpSession) resultadoLogin.get().getRequest().getSession(false);
            assertThat(sessaoLogin).isNotNull();
            getJson("/api/v1/auth/me", sessaoLogin).andExpect(status().isUnauthorized());

            postJson(CAMINHO_LOGIN, Map.of("email", conta.email(), "senha", novaSenha), csrfLogin, null)
                    .andExpect(status().isNoContent());
        } finally {
            liberarLogin.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private void marcarApplicationNameParaBloqueio(String appName) {
        Connection conexao = DataSourceUtils.getConnection(dataSource);
        try (Statement stmt = conexao.createStatement()) {
            stmt.execute("SET LOCAL application_name = '" + appName + "'");
        } catch (Exception e) {
            throw new RuntimeException("Falha ao marcar application_name para observação de bloqueio", e);
        }
    }
}
