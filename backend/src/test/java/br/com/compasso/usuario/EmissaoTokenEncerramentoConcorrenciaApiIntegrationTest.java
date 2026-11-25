package br.com.compasso.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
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

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.shared.email.EmailMessage;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.UsuarioService;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class EmissaoTokenEncerramentoConcorrenciaApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";
    private static final String ASSUNTO_RECUPERACAO = "Recuperação de senha do Compasso";
    private static final String ASSUNTO_VERIFICACAO = "Confirme seu e-mail no Compasso";

    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private DataSource dataSource;
    @MockitoSpyBean
    private UsuarioService usuarioService;

    @Test
    void recuperacao_emissaoPrimeiro_encerramentoDepoisRemoveTokenSemReuso() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        Csrf csrfRec = csrf();
        String bodyRec = objectMapper.writeValueAsString(Map.of("email", conta.email()));

        cenarioEmissaoVsEncerramento(usuarioId, conta,
                () -> postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrfRec, null).andReturn(),
                resultadoEmissao -> {
                    assertThat(resultadoEmissao.getResponse().getStatus()).isEqualTo(202);
                    String token = tokenDeRecuperacao(conta.email());
                    assertThat(token).isNotBlank();

                    // Após encerramento vencer no final, token emitido antes não pode ser reutilizável.
                    postJson("/api/v1/auth/password-recovery/confirm",
                            Map.of("token", token, "novaSenha", "NovaSenha123"), csrf(), null)
                            .andExpect(status().isConflict());

                    Integer tokens = jdbcTemplate.queryForObject(
                            "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND tipo = 'recuperacao_senha'",
                            Integer.class, usuarioId);
                    assertThat(tokens).isZero();
                },
                true);
    }

    @Test
    void recuperacao_encerramentoPrimeiro_naoEmiteTokenNemEnviaEmail() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        clearInvocations(emailSender);

        cenarioEmissaoVsEncerramento(usuarioId, conta,
                () -> postJson("/api/v1/auth/password-recovery", Map.of("email", conta.email()), csrf(), null).andReturn(),
                resultadoEmissao -> {
                    assertThat(resultadoEmissao.getResponse().getStatus()).isEqualTo(202);
                    Integer tokens = jdbcTemplate.queryForObject(
                            "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND tipo = 'recuperacao_senha'",
                            Integer.class, usuarioId);
                    assertThat(tokens).isZero();
                    assertThat(emailsEnviados(conta.email(), ASSUNTO_RECUPERACAO)).isZero();
                },
                false);
    }

    @Test
    void verificacaoReenvio_emissaoPrimeiro_encerramentoDepoisRemoveTokenSemReuso() throws Exception {
        ContaTeste conta = contaAutenticadaParaReenvio();
        UUID usuarioId = usuarioIdPorEmail(conta.email());

        cenarioEmissaoVsEncerramento(usuarioId, conta,
                () -> postJson("/api/v1/auth/verification/resend", Map.of("email", conta.email()), csrf(), null).andReturn(),
                resultadoEmissao -> {
                    assertThat(resultadoEmissao.getResponse().getStatus()).isEqualTo(202);
                    String token = tokenDeVerificacao(conta.email());
                    assertThat(token).isNotBlank();

                    postJson("/api/v1/auth/verify-email", Map.of("token", token), csrf(), null)
                            .andExpect(status().isConflict());

                    Integer tokens = jdbcTemplate.queryForObject(
                            "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND tipo = 'verificacao_email'",
                            Integer.class, usuarioId);
                    assertThat(tokens).isZero();
                },
                true);
    }

    @Test
    void verificacaoReenvio_encerramentoPrimeiro_naoEmiteTokenNemEnviaEmail() throws Exception {
        ContaTeste conta = contaAutenticadaParaReenvio();
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        clearInvocations(emailSender);

        cenarioEmissaoVsEncerramento(usuarioId, conta,
                () -> postJson("/api/v1/auth/verification/resend", Map.of("email", conta.email()), csrf(), null).andReturn(),
                resultadoEmissao -> {
                    assertThat(resultadoEmissao.getResponse().getStatus()).isEqualTo(202);
                    Integer tokens = jdbcTemplate.queryForObject(
                            "SELECT count(*) FROM token_conta WHERE usuario_id = ? AND tipo = 'verificacao_email'",
                            Integer.class, usuarioId);
                    assertThat(tokens).isZero();
                    assertThat(emailsEnviados(conta.email(), ASSUNTO_VERIFICACAO)).isZero();
                },
                false);
    }

    /**
     * Reenvio exige conta não verificada; encerramento exige sessão autenticada.
     * Para reproduzir a corrida por HTTP, autentica e depois marca e-mail como
     * não verificado via setup de teste (a sessão já autenticada permanece válida).
     */
    private ContaTeste contaAutenticadaParaReenvio() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        jdbcTemplate.update("UPDATE usuario SET email_verificado_em = NULL WHERE email = ?", conta.email());
        jdbcTemplate.update("DELETE FROM token_conta WHERE usuario_id = (SELECT id_usuario FROM usuario WHERE email = ?) AND tipo = 'verificacao_email'", conta.email());
        clearInvocations(emailSender);
        return conta;
    }

    @FunctionalInterface
    interface AcaoEmissao {
        MvcResult executar() throws Exception;
    }

    @FunctionalInterface
    interface VerificacaoEmissao {
        void verificar(MvcResult resultadoEmissao) throws Exception;
    }

    private void cenarioEmissaoVsEncerramento(UUID usuarioId, ContaTeste conta, AcaoEmissao emissao,
            VerificacaoEmissao verificacao, boolean emissaoPrimeiro) throws Exception {
        CountDownLatch primeiroAdquiriuLock = new CountDownLatch(1);
        CountDownLatch liberarPrimeiro = new CountDownLatch(1);
        CountDownLatch segundoTentouLock = new CountDownLatch(1);
        AtomicBoolean coordenar = new AtomicBoolean(false);
        AtomicReference<Thread> threadPrimeiro = new AtomicReference<>();
        String appPrimeiro = "rf286-emissao-primeiro-" + UUID.randomUUID();
        String appSegundo = "rf286-emissao-segundo-" + UUID.randomUUID();

        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (usuarioId.equals(id) && coordenar.get()) {
                Thread atual = Thread.currentThread();
                if (threadPrimeiro.get() == null) {
                    threadPrimeiro.compareAndSet(null, atual);
                }
                if (atual.equals(threadPrimeiro.get())) {
                    marcarApplicationName(appPrimeiro);
                    Object resultado = inv.callRealMethod();
                    primeiroAdquiriuLock.countDown();
                    await(liberarPrimeiro);
                    return resultado;
                }
                marcarApplicationName(appSegundo);
                segundoTentouLock.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEmi = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEmi = new AtomicReference<>();

            coordenar.set(true);
            Runnable acaoEnc = () -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            };
            Runnable acaoEmi = () -> {
                try {
                    resultadoEmi.set(emissao.executar());
                } catch (Throwable t) {
                    erroEmi.set(t);
                }
            };

            Future<?> f1;
            Future<?> f2;
            if (emissaoPrimeiro) {
                f1 = pool.submit(acaoEmi);
                assertThat(primeiroAdquiriuLock.await(15, TimeUnit.SECONDS)).isTrue();
                f2 = pool.submit(acaoEnc);
            } else {
                f1 = pool.submit(acaoEnc);
                assertThat(primeiroAdquiriuLock.await(15, TimeUnit.SECONDS)).isTrue();
                f2 = pool.submit(acaoEmi);
            }

            assertThat(segundoTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(appSegundo, appPrimeiro);
            liberarPrimeiro.countDown();

            f1.get(30, TimeUnit.SECONDS);
            f2.get(30, TimeUnit.SECONDS);
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroEmi.get() != null) throw new AssertionError("emissao falhou", erroEmi.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            verificacao.verificar(resultadoEmi.get());

            Boolean encerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
            assertThat(encerrada).isTrue();
        } finally {
            liberarPrimeiro.countDown();
            coordenar.set(false);
            org.mockito.Mockito.reset(usuarioService);
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private long emailsEnviados(String email, String assunto) {
        ArgumentCaptor<EmailMessage> captura = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailSender, atLeastOnce()).enviar(captura.capture());
        return captura.getAllValues().stream()
                .filter(m -> m.destinatario().equals(email) && m.assunto().equals(assunto))
                .count();
    }

    private UUID usuarioIdPorEmail(String email) {
        return jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, email);
    }

    private void await(CountDownLatch latch) throws InterruptedException {
        if (!latch.await(60, TimeUnit.SECONDS)) {
            throw new AssertionError("timeout aguardando latch");
        }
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
