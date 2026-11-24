package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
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
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.UsuarioService;

import javax.sql.DataSource;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class EncerrarContaConcorrenciaIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private DataSource dataSource;

    @MockitoSpyBean
    private SessionRegistry sessionRegistry;

    @MockitoSpyBean
    private AlunoService alunoService;

    @MockitoSpyBean
    private ProfessorService professorService;

    @MockitoSpyBean
    private UsuarioService usuarioService;

    @AfterEach
    void resetSpies() {
        org.mockito.Mockito.reset(sessionRegistry, alunoService, professorService, usuarioService);
    }

    @Test
    void loginIniciadoPrimeiro_encerramentoEsperaEInvalidaSessaoNova() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        Csrf csrfLogin = csrf();

        CountDownLatch loginNoRegistro = new CountDownLatch(1);
        CountDownLatch liberarLogin = new CountDownLatch(1);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            Object principal = inv.getArgument(1);
            if (principal instanceof br.com.compasso.usuario.security.UsuarioAutenticado p
                    && usuarioId.equals(p.id()) && loginNoRegistro.getCount() > 0) {
                loginNoRegistro.countDown();
                await(liberarLogin);
            }
            return resultado;
        }).when(sessionRegistry).registerNewSession(any(), any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoLogin = new AtomicReference<>();
            AtomicReference<Throwable> erroLogin = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            Future<?> fLogin = pool.submit(() -> {
                try {
                    resultadoLogin.set(postJson("/api/v1/auth/login",
                            Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn());
                } catch (Throwable t) {
                    erroLogin.set(t);
                }
            });

            assertThat(loginNoRegistro.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            // Encerramento deve chegar ao lock do usuário e aguardar a transação de login.
            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fEnc.isDone()).isFalse();

            liberarLogin.countDown();
            fLogin.get(15, TimeUnit.SECONDS);
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroLogin.get() != null) throw new AssertionError("login falhou", erroLogin.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoLogin.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);

            MockHttpSession sessaoNova = (MockHttpSession) resultadoLogin.get().getRequest().getSession(false);
            assertThat(sessaoNova).isNotNull();
            getJson("/api/v1/auth/me", sessaoNova).andExpect(status().isUnauthorized());
        } finally {
            liberarLogin.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoIniciadoPrimeiro_loginFalhaSemCriarSessaoAutenticada() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        Csrf csrfLogin = csrf();

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        UUID professorId = professorIdPorUsuario(usuarioId);
        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoLogin = new AtomicReference<>();
            AtomicReference<Throwable> erroLogin = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch loginTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockLogin = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, loginTentouLock, observarLockLogin);

            observarLockLogin.set(true);
            Future<?> fLogin = pool.submit(() -> {
                try {
                    resultadoLogin.set(postJson("/api/v1/auth/login",
                            Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn());
                } catch (Throwable t) {
                    erroLogin.set(t);
                }
            });

            assertThat(loginTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fLogin.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);
            fLogin.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroLogin.get() != null) throw new AssertionError("login falhou", erroLogin.get());

            assertThat(resultadoEnc.get().getResponse().getStatus())
                    .as("enc err=" + resultadoEnc.get().getResolvedException() + " body=" + resultadoEnc.get().getResponse().getContentAsString())
                    .isEqualTo(204);
            Boolean encerrada = jdbcTemplate.queryForObject("SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
            String emailDb = jdbcTemplate.queryForObject("SELECT email FROM usuario WHERE id_usuario = ?", String.class, usuarioId);
            Boolean ativo = jdbcTemplate.queryForObject("SELECT ativo FROM usuario WHERE id_usuario = ?", Boolean.class, usuarioId);
            Object encerramentoSolicitado = jdbcTemplate.queryForObject("SELECT encerramento_solicitado_em FROM usuario WHERE id_usuario = ?", Object.class, usuarioId);
            Integer tokens = jdbcTemplate.queryForObject("SELECT count(*) FROM token_conta WHERE usuario_id = ?", Integer.class, usuarioId);
            String nomeProf = jdbcTemplate.queryForObject("SELECT nome FROM professor WHERE id_professor = ?", String.class, professorId);
            Integer perfis = jdbcTemplate.queryForObject("SELECT count(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
            Integer analytics = jdbcTemplate.queryForObject("SELECT count(*) FROM evento_analytics WHERE professor_id = ?", Integer.class, professorId);
            Object ultimoAcesso = jdbcTemplate.queryForObject("SELECT ultimo_acesso_em FROM usuario WHERE id_usuario = ?", Object.class, usuarioId);
            Object emailVerificado = jdbcTemplate.queryForObject("SELECT email_verificado_em FROM usuario WHERE id_usuario = ?", Object.class, usuarioId);
            assertThat(encerrada).as("conta deve estar encerrada após commit; email=" + emailDb
                    + " ativo=" + ativo + " encerramentoSolicitado=" + encerramentoSolicitado
                    + " tokens=" + tokens + " nomeProf=" + nomeProf
                    + " perfis=" + perfis + " analytics=" + analytics
                    + " ultimoAcesso=" + ultimoAcesso + " emailVerificado=" + emailVerificado
                    + " loginStatus=" + resultadoLogin.get().getResponse().getStatus()
                    + " loginBody=" + resultadoLogin.get().getResponse().getContentAsString()
                    + " bodyEnc=" + resultadoEnc.get().getResponse().getContentAsString()).isTrue();
            assertThat(resultadoLogin.get().getResponse().getStatus()).isIn(401, 403);

            MockHttpSession sessaoLogin = (MockHttpSession) resultadoLogin.get().getRequest().getSession(false);
            if (sessaoLogin != null) {
                getJson("/api/v1/auth/me", sessaoLogin).andExpect(status().isUnauthorized());
            }
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoIniciadoPrimeiro_criacaoDeAlunoFalhaSemPiiPersistida() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        Csrf csrfCriacao = csrfDoUsuario(conta);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        UUID professorId = professorIdPorUsuario(usuarioId);
        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoCriacao = new AtomicReference<>();
            AtomicReference<Throwable> erroCriacao = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch criacaoTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockCriacao = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, criacaoTentouLock, observarLockCriacao);

            observarLockCriacao.set(true);
            Future<?> fCriacao = pool.submit(() -> {
                try {
                    resultadoCriacao.set(postJson("/api/v1/alunos", Map.of(
                            "nome", "Aluno Concorrente",
                            "telefone", "11999999999",
                            "email", "concorrente@exemplo.test",
                            "dataNascimento", "2000-01-01"), csrfCriacao, conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroCriacao.set(t);
                }
            });

            assertThat(criacaoTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fCriacao.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);
            fCriacao.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroCriacao.get() != null) throw new AssertionError("criação falhou", erroCriacao.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoCriacao.get().getResponse().getStatus()).isIn(409, 401, 403);

            Integer alunosIdentificaveis = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM aluno a JOIN professor p ON p.id_professor = a.professor_id WHERE p.id_usuario = ? AND a.anonimizado_em IS NULL",
                    Integer.class, usuarioId);
            assertThat(alunosIdentificaveis).isZero();
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void falhaDuranteRegistroDeSessao_naoDeixaSessaoAutenticada() throws Exception {
        ContaTeste conta = contaAutenticada();
        Csrf csrfLogin = csrf();
        UUID usuarioId = usuarioIdPorEmail(conta.email());

        doAnswer(inv -> {
            Object principal = inv.getArgument(1);
            if (principal instanceof br.com.compasso.usuario.security.UsuarioAutenticado p
                    && usuarioId.equals(p.id())) {
                throw new RuntimeException("falha registro sessão");
            }
            return inv.callRealMethod();
        }).when(sessionRegistry).registerNewSession(any(), any());

        MvcResult resultado = postJson("/api/v1/auth/login",
                Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn();
        assertThat(resultado.getResponse().getStatus()).isIn(401, 403, 500);

        MockHttpSession sessao = (MockHttpSession) resultado.getRequest().getSession(false);
        if (sessao != null) {
            getJson("/api/v1/auth/me", sessao).andExpect(status().isUnauthorized());
        }

        // Login normal continua funcionando após falha transitória.
        org.mockito.Mockito.reset(sessionRegistry);
        org.mockito.Mockito.doAnswer(inv -> inv.callRealMethod()).when(sessionRegistry).registerNewSession(any(), any());
        org.mockito.Mockito.doAnswer(inv -> inv.callRealMethod()).when(sessionRegistry).getAllSessions(any(), anyBoolean());
        org.mockito.Mockito.doAnswer(inv -> inv.callRealMethod()).when(sessionRegistry).removeSessionInformation(any());
        Csrf csrfNovo = csrf();
        MvcResult ok = postJson("/api/v1/auth/login",
                Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfNovo, null).andReturn();
        assertThat(ok.getResponse().getStatus()).isEqualTo(204);
        MockHttpSession sessaoOk = (MockHttpSession) ok.getRequest().getSession(false);
        getJson("/api/v1/auth/me", sessaoOk).andExpect(status().isOk());
    }

    @Test
    void criacaoIniciadaPrimeiro_encerramentoIncluiAlunoCriado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        SessaoAutenticada sessaoEncerramento = login(conta.email(), SENHA_PADRAO, csrf());

        CountDownLatch criacaoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarCriacao = new CountDownLatch(1);
        AtomicReference<Boolean> pausarCriacao = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            if (Boolean.TRUE.equals(pausarCriacao.get()) && criacaoNoPonto.getCount() > 0) {
                // obterPorUsuarioId é chamado após garantirContaAtivaParaEscrita (lock já adquirido)
                criacaoNoPonto.countDown();
                await(liberarCriacao);
            }
            return resultado;
        }).when(professorService).obterPorUsuarioId(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoCriacao = new AtomicReference<>();
            AtomicReference<Throwable> erroCriacao = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarCriacao.set(true);
            Future<?> fCriacao = pool.submit(() -> {
                try {
                    resultadoCriacao.set(postJson("/api/v1/alunos", Map.of(
                            "nome", "Aluno Concorrente Criado",
                            "telefone", "11999999999",
                            "email", "criado-durante@exemplo.test",
                            "dataNascimento", "2000-01-01"), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroCriacao.set(t);
                } finally {
                    pausarCriacao.set(false);
                }
            });

            assertThat(criacaoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEncerramento.csrf(), sessaoEncerramento.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fEnc.isDone()).isFalse();

            liberarCriacao.countDown();
            fCriacao.get(15, TimeUnit.SECONDS);
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroCriacao.get() != null) throw new AssertionError("criação falhou", erroCriacao.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoCriacao.get().getResponse().getStatus()).isEqualTo(201);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);

            Integer identificaveis = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM aluno a JOIN professor p ON p.id_professor = a.professor_id WHERE p.id_usuario = ? AND a.anonimizado_em IS NULL",
                    Integer.class, usuarioId);
            assertThat(identificaveis).isZero();
            Integer total = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM aluno a JOIN professor p ON p.id_professor = a.professor_id WHERE p.id_usuario = ?",
                    Integer.class, usuarioId);
            assertThat(total).isGreaterThanOrEqualTo(1);
        } finally {
            liberarCriacao.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void atualizacaoIniciadaPrimeiro_encerramentoAnonimizaSemReintroduzirPii() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        SessaoAutenticada sessaoEnc = login(conta.email(), SENHA_PADRAO, csrf());

        UUID alunoId = criarAluno(conta, "Aluno Original");

        CountDownLatch atualizacaoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarAtualizacao = new CountDownLatch(1);
        AtomicReference<Boolean> pausarAtualizacao = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            if (Boolean.TRUE.equals(pausarAtualizacao.get()) && atualizacaoNoPonto.getCount() > 0) {
                atualizacaoNoPonto.countDown();
                await(liberarAtualizacao);
            }
            return resultado;
        }).when(professorService).obterPorUsuarioId(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoAtualizacao = new AtomicReference<>();
            AtomicReference<Throwable> erroAtualizacao = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarAtualizacao.set(true);
            Future<?> fAtualizacao = pool.submit(() -> {
                try {
                    MockHttpSession sessaoPatch = conta.sessao();
                    Csrf csrfPatch = conta.csrf();
                    MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch("/api/v1/alunos/" + alunoId)
                            .contentType("application/merge-patch+json")
                            .content("{\"nome\":\"Nome Alterado\",\"email\":\"alterado@exemplo.test\"}")
                            .session(sessaoPatch)
                            .header("X-XSRF-TOKEN", csrfPatch.token())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", csrfPatch.token()));
                    resultadoAtualizacao.set(mockMvc.perform(req).andReturn());
                } catch (Throwable t) {
                    erroAtualizacao.set(t);
                } finally {
                    pausarAtualizacao.set(false);
                }
            });

            assertThat(atualizacaoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEnc.csrf(), sessaoEnc.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fEnc.isDone()).isFalse();

            liberarAtualizacao.countDown();
            fAtualizacao.get(15, TimeUnit.SECONDS);
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroAtualizacao.get() != null) throw new AssertionError("atualização falhou", erroAtualizacao.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoAtualizacao.get().getResponse().getStatus()).isEqualTo(200);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);

            Map<String, Object> aluno = jdbcTemplate.queryForMap("SELECT nome, email, anonimizado_em FROM aluno WHERE id_aluno = ?", alunoId);
            assertThat(aluno.get("anonimizado_em")).isNotNull();
            assertThat(String.valueOf(aluno.get("nome"))).doesNotContain("Alterado").doesNotContain("Original");
            assertThat(String.valueOf(aluno.get("email"))).doesNotContain("alterado@exemplo.test");
        } finally {
            liberarAtualizacao.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoIniciadoPrimeiro_atualizacaoFalhaSemReintroduzirPii() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);

        UUID alunoId = criarAluno(conta, "Aluno Atualizar");

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoAtualizacao = new AtomicReference<>();
            AtomicReference<Throwable> erroAtualizacao = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch atualizacaoTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockAtualizacao = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, atualizacaoTentouLock, observarLockAtualizacao);

            observarLockAtualizacao.set(true);
            Future<?> fAtualizacao = pool.submit(() -> {
                try {
                    MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch("/api/v1/alunos/" + alunoId)
                            .contentType("application/merge-patch+json")
                            .content("{\"nome\":\"Nao Deve Voltar\",\"email\":\"naodeve@exemplo.test\"}")
                            .session(conta.sessao())
                            .header("X-XSRF-TOKEN", conta.csrf().token())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()));
                    resultadoAtualizacao.set(mockMvc.perform(req).andReturn());
                } catch (Throwable t) {
                    erroAtualizacao.set(t);
                }
            });

            assertThat(atualizacaoTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fAtualizacao.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);
            fAtualizacao.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroAtualizacao.get() != null) throw new AssertionError("atualização falhou", erroAtualizacao.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoAtualizacao.get().getResponse().getStatus()).isIn(401, 403, 409);

            Map<String, Object> aluno = jdbcTemplate.queryForMap("SELECT nome, email, anonimizado_em, ativo FROM aluno WHERE id_aluno = ?", alunoId);
            assertThat(aluno.get("anonimizado_em")).isNotNull();
            assertThat(String.valueOf(aluno.get("nome"))).doesNotContain("Nao Deve Voltar").doesNotContain("Aluno Atualizar");
            assertThat(String.valueOf(aluno.get("email"))).doesNotContain("naodeve@exemplo.test");
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoProfessorA_naoBloqueiaCriacaoProfessorB() throws Exception {
        ContaTeste contaA = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaB);
        UUID usuarioA = usuarioIdPorEmail(contaA.email());
        UUID professorA = professorIdPorUsuario(usuarioA);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorA.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoCriacaoB = new AtomicReference<>();
            AtomicReference<Throwable> erroCriacaoB = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), contaA.csrf(), contaA.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fCriacaoB = pool.submit(() -> {
                try {
                    resultadoCriacaoB.set(postJson("/api/v1/alunos", Map.of(
                            "nome", "Aluno B Isolado",
                            "telefone", "11999999999",
                            "email", "alunob@exemplo.test",
                            "dataNascimento", "2000-01-01"), contaB.csrf(), contaB.sessao()).andReturn());
                } catch (Throwable t) {
                    erroCriacaoB.set(t);
                }
            });

            // Criação em B deve concluir mesmo com encerramento de A pausado.
            fCriacaoB.get(15, TimeUnit.SECONDS);
            assertThat(fEnc.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroCriacaoB.get() != null) throw new AssertionError("criação B falhou", erroCriacaoB.get());

            assertThat(resultadoCriacaoB.get().getResponse().getStatus()).isEqualTo(201);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void atualizacaoProfessorIniciadaPrimeiro_encerramentoEsperaEAnonimizaDadosAtualizados() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        SessaoAutenticada sessaoEnc = login(conta.email(), SENHA_PADRAO, csrf());

        CountDownLatch atualizacaoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarAtualizacao = new CountDownLatch(1);
        AtomicReference<Boolean> pausarAtualizacao = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            if (Boolean.TRUE.equals(pausarAtualizacao.get()) && usuarioId.equals(inv.getArgument(0))
                    && atualizacaoNoPonto.getCount() > 0) {
                atualizacaoNoPonto.countDown();
                await(liberarAtualizacao);
            }
            return resultado;
        }).when(professorService).obterPorUsuarioId(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoAtualizacao = new AtomicReference<>();
            AtomicReference<Throwable> erroAtualizacao = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarAtualizacao.set(true);
            Future<?> fAtualizacao = pool.submit(() -> {
                try {
                    MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch("/api/v1/professor")
                            .contentType("application/merge-patch+json")
                            .content("{\"nome\":\"Nome Atualizado Concorrente\",\"razaoSocial\":\"Razao Atualizada\"}")
                            .session(conta.sessao())
                            .header("X-XSRF-TOKEN", conta.csrf().token())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()));
                    resultadoAtualizacao.set(mockMvc.perform(req).andReturn());
                } catch (Throwable t) {
                    erroAtualizacao.set(t);
                } finally {
                    pausarAtualizacao.set(false);
                }
            });

            assertThat(atualizacaoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEnc.csrf(), sessaoEnc.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fEnc.isDone()).isFalse();

            liberarAtualizacao.countDown();
            fAtualizacao.get(15, TimeUnit.SECONDS);
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroAtualizacao.get() != null) throw new AssertionError("atualização professor falhou", erroAtualizacao.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoAtualizacao.get().getResponse().getStatus()).isEqualTo(200);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);

            Map<String, Object> professor = jdbcTemplate.queryForMap(
                    "SELECT nome, razao_social, email_contato, telefone_contato, instagram_url, cnpj FROM professor WHERE id_usuario = ?",
                    usuarioId);
            assertThat(String.valueOf(professor.get("nome"))).doesNotContain("Atualizado Concorrente");
            assertThat(String.valueOf(professor.get("razao_social"))).doesNotContain("Razao Atualizada");
            assertThat(professor.get("email_contato")).isNull();
            assertThat(professor.get("telefone_contato")).isNull();
            assertThat(professor.get("instagram_url")).isNull();
            assertThat(String.valueOf(professor.get("cnpj"))).doesNotContain(conta.cnpj());
        } finally {
            liberarAtualizacao.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoIniciadoPrimeiro_atualizacaoProfessorFalhaSemReintroduzirPii() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoAtualizacao = new AtomicReference<>();
            AtomicReference<Throwable> erroAtualizacao = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch atualizacaoTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockAtualizacao = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, atualizacaoTentouLock, observarLockAtualizacao);

            observarLockAtualizacao.set(true);
            Future<?> fAtualizacao = pool.submit(() -> {
                try {
                    MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch("/api/v1/professor")
                            .contentType("application/merge-patch+json")
                            .content("{\"nome\":\"Nao Deve Voltar\",\"razaoSocial\":\"Nao Deve\"}")
                            .session(conta.sessao())
                            .header("X-XSRF-TOKEN", conta.csrf().token())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()));
                    resultadoAtualizacao.set(mockMvc.perform(req).andReturn());
                } catch (Throwable t) {
                    erroAtualizacao.set(t);
                }
            });

            assertThat(atualizacaoTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fAtualizacao.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);
            fAtualizacao.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroAtualizacao.get() != null) throw new AssertionError("atualização professor falhou", erroAtualizacao.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoAtualizacao.get().getResponse().getStatus()).isIn(401, 403, 409);

            Map<String, Object> professor = jdbcTemplate.queryForMap(
                    "SELECT nome, razao_social, email_contato, telefone_contato FROM professor WHERE id_usuario = ?",
                    usuarioId);
            assertThat(String.valueOf(professor.get("nome"))).doesNotContain("Nao Deve Voltar");
            assertThat(String.valueOf(professor.get("razao_social"))).doesNotContain("Nao Deve");
            assertThat(professor.get("email_contato")).isNull();
            assertThat(professor.get("telefone_contato")).isNull();
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void publicacaoIniciadaPrimeiro_encerramentoEsperaERemovePerfil() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);
        SessaoAutenticada sessaoEnc = login(conta.email(), SENHA_PADRAO, csrf());

        CountDownLatch publicacaoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarPublicacao = new CountDownLatch(1);
        AtomicReference<Boolean> pausarPublicacao = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            if (Boolean.TRUE.equals(pausarPublicacao.get()) && usuarioId.equals(inv.getArgument(0))
                    && publicacaoNoPonto.getCount() > 0) {
                publicacaoNoPonto.countDown();
                await(liberarPublicacao);
            }
            return resultado;
        }).when(professorService).obterPorUsuarioId(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoPublicacao = new AtomicReference<>();
            AtomicReference<Throwable> erroPublicacao = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarPublicacao.set(true);
            Future<?> fPublicacao = pool.submit(() -> {
                try {
                    resultadoPublicacao.set(postJson("/api/v1/publico/perfil/publicacao",
                            payloadPublicacao("slug-concorrente-" + usuarioId.toString().substring(0, 8)),
                            conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroPublicacao.set(t);
                } finally {
                    pausarPublicacao.set(false);
                }
            });

            assertThat(publicacaoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEnc.csrf(), sessaoEnc.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fEnc.isDone()).isFalse();

            liberarPublicacao.countDown();
            fPublicacao.get(15, TimeUnit.SECONDS);
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroPublicacao.get() != null) throw new AssertionError("publicação falhou", erroPublicacao.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoPublicacao.get().getResponse().getStatus()).isEqualTo(200);
            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);

            Integer perfis = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
            assertThat(perfis).isZero();
            Map<String, Object> professor = jdbcTemplate.queryForMap(
                    "SELECT nome, razao_social, email_contato, telefone_contato, instagram_url FROM professor WHERE id_usuario = ?",
                    usuarioId);
            assertThat(String.valueOf(professor.get("nome"))).doesNotContain("Atualizado");
            assertThat(professor.get("email_contato")).isNull();
            assertThat(professor.get("telefone_contato")).isNull();
            assertThat(professor.get("instagram_url")).isNull();
        } finally {
            liberarPublicacao.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoIniciadoPrimeiro_publicacaoFalhaSemRepublicarPerfil() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoPublicacao = new AtomicReference<>();
            AtomicReference<Throwable> erroPublicacao = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            CountDownLatch publicacaoTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockPublicacao = new AtomicReference<>(false);
            observarTentativaLockUsuario(usuarioId, publicacaoTentouLock, observarLockPublicacao);

            observarLockPublicacao.set(true);
            Future<?> fPublicacao = pool.submit(() -> {
                try {
                    resultadoPublicacao.set(postJson("/api/v1/publico/perfil/publicacao",
                            payloadPublicacao("slug-nao-deve-" + usuarioId.toString().substring(0, 8)),
                            conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroPublicacao.set(t);
                }
            });

            assertThat(publicacaoTentouLock.await(15, TimeUnit.SECONDS)).isTrue();
            aguardarBloqueioRealUsuario(usuarioId);
            assertThat(fPublicacao.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);
            fPublicacao.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroPublicacao.get() != null) throw new AssertionError("publicação falhou", erroPublicacao.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoPublicacao.get().getResponse().getStatus()).isIn(401, 403, 409);

            Integer perfis = jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
            assertThat(perfis).isZero();
            Map<String, Object> professor = jdbcTemplate.queryForMap(
                    "SELECT nome, razao_social, email_contato, telefone_contato, instagram_url FROM professor WHERE id_usuario = ?",
                    usuarioId);
            assertThat(String.valueOf(professor.get("nome"))).doesNotContain("Nao Deve");
            assertThat(professor.get("email_contato")).isNull();
            assertThat(professor.get("telefone_contato")).isNull();
            assertThat(professor.get("instagram_url")).isNull();
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    void encerramentoProfessorA_naoBloqueiaAtualizacaoEPublicacaoProfessorB() throws Exception {
        ContaTeste contaA = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaB);
        UUID usuarioA = usuarioIdPorEmail(contaA.email());
        UUID professorA = professorIdPorUsuario(usuarioA);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (professorA.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(3);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoAtualizacaoB = new AtomicReference<>();
            AtomicReference<Throwable> erroAtualizacaoB = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoPublicacaoB = new AtomicReference<>();
            AtomicReference<Throwable> erroPublicacaoB = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), contaA.csrf(), contaA.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fAtualizacaoB = pool.submit(() -> {
                try {
                    MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch("/api/v1/professor")
                            .contentType("application/merge-patch+json")
                            .content("{\"nome\":\"Professor B Atualizado\"}")
                            .session(contaB.sessao())
                            .header("X-XSRF-TOKEN", contaB.csrf().token())
                            .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", contaB.csrf().token()));
                    resultadoAtualizacaoB.set(mockMvc.perform(req).andReturn());
                } catch (Throwable t) {
                    erroAtualizacaoB.set(t);
                }
            });

            Future<?> fPublicacaoB = pool.submit(() -> {
                try {
                    resultadoPublicacaoB.set(postJson("/api/v1/publico/perfil/publicacao",
                            payloadPublicacao("slug-prof-b-" + UUID.randomUUID().toString().substring(0, 8)),
                            contaB.csrf(), contaB.sessao()).andReturn());
                } catch (Throwable t) {
                    erroPublicacaoB.set(t);
                }
            });

            fAtualizacaoB.get(15, TimeUnit.SECONDS);
            fPublicacaoB.get(15, TimeUnit.SECONDS);
            assertThat(fEnc.isDone()).isFalse();

            liberarEncerramento.countDown();
            fEnc.get(15, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroAtualizacaoB.get() != null) throw new AssertionError("atualização B falhou", erroAtualizacaoB.get());
            if (erroPublicacaoB.get() != null) throw new AssertionError("publicação B falhou", erroPublicacaoB.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            assertThat(resultadoAtualizacaoB.get().getResponse().getStatus()).isEqualTo(200);
            assertThat(resultadoPublicacaoB.get().getResponse().getStatus()).isEqualTo(200);
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    /**
     * Evid?ncia determin?stica de bloqueio real no PostgreSQL: a sess?o da opera??o
     * concorrente (identificada por application_name rf44-&lt;usuarioId&gt;) est?
     * bloqueada em lock na rela??o usuario, com pg_blocking_pids apontando para a
     * transa??o bloqueadora ativa/idle in transaction.
     */
    private void aguardarBloqueioRealUsuario(UUID usuarioId) {
        String appName = applicationNameBloqueio(usuarioId);
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
        List<Map<String, Object>> bloqueados = List.of();
        while (System.nanoTime() < deadline) {
            bloqueados = jdbcTemplate.queryForList(
                    """
                    SELECT blocked.pid AS blocked_pid,
                           blocked.application_name,
                           pg_blocking_pids(blocked.pid)::text AS blockers,
                           blocked.wait_event_type,
                           blocked.state,
                           blocked.query,
                           holder.pid AS holder_pid,
                           holder.state AS holder_state,
                           holder.application_name AS holder_application_name
                    FROM pg_stat_activity blocked
                    JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS holder_pid ON true
                    JOIN pg_stat_activity holder ON holder.pid = holder_pid
                    WHERE blocked.datname = current_database()
                      AND blocked.pid <> pg_backend_pid()
                      AND blocked.application_name = ?
                      AND cardinality(pg_blocking_pids(blocked.pid)) > 0
                      AND blocked.wait_event_type = 'Lock'
                      AND holder.state IN ('active', 'idle in transaction')
                      AND (
                          EXISTS (
                              SELECT 1
                              FROM pg_locks l
                              JOIN pg_class c ON c.oid = l.relation
                              WHERE l.pid = blocked.pid
                                AND NOT l.granted
                                AND c.relname = 'usuario'
                          )
                          OR (
                              blocked.query ILIKE '%usuario%'
                              AND (blocked.query ILIKE '%for update%' OR blocked.query ILIKE '%for no key update%')
                          )
                      )
                    """,
                    appName);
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
        throw new AssertionError("Timeout aguardando bloqueio real no PostgreSQL para " + appName
                + " na rela??o usuario. Snapshot=" + snapshot + " ultimoResultado=" + bloqueados);
    }

    private String applicationNameBloqueio(UUID usuarioId) {
        return "rf44-" + usuarioId;
    }

    private void marcarApplicationNameParaBloqueio(UUID usuarioId) {
        Connection conexao = DataSourceUtils.getConnection(dataSource);
        try (Statement stmt = conexao.createStatement()) {
            stmt.execute("SET LOCAL application_name = '" + applicationNameBloqueio(usuarioId) + "'");
        } catch (Exception e) {
            throw new RuntimeException("Falha ao marcar application_name para observa??o de bloqueio", e);
        }
    }

    private void observarTentativaLockUsuario(UUID usuarioId, CountDownLatch latch, AtomicReference<Boolean> observar) {
        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (Boolean.TRUE.equals(observar.get()) && usuarioId.equals(id) && latch.getCount() > 0) {
                marcarApplicationNameParaBloqueio(usuarioId);
                latch.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).obterPorIdParaAtualizacao(any());
        doAnswer(inv -> {
            UUID id = inv.getArgument(0);
            if (Boolean.TRUE.equals(observar.get()) && usuarioId.equals(id) && latch.getCount() > 0) {
                marcarApplicationNameParaBloqueio(usuarioId);
                latch.countDown();
            }
            return inv.callRealMethod();
        }).when(usuarioService).garantirContaAtivaParaEscrita(any());
    }

    private void await(CountDownLatch latch) throws InterruptedException {
        if (!latch.await(15, TimeUnit.SECONDS)) {
            throw new AssertionError("timeout aguardando latch");
        }
    }

    private UUID usuarioIdPorEmail(String email) {
        return jdbcTemplate.queryForObject("SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, email);
    }

    private UUID professorIdPorUsuario(UUID usuarioId) {
        return jdbcTemplate.queryForObject("SELECT id_professor FROM professor WHERE id_usuario = ?", UUID.class, usuarioId);
    }

    private Csrf csrfDoUsuario(ContaTeste conta) throws Exception {
        return conta.csrf();
    }

    private UUID criarAluno(ContaTeste conta, String nome) throws Exception {
        String resposta = postJson("/api/v1/alunos", Map.of(
                "nome", nome,
                "telefone", "11999999999",
                "email", nome.toLowerCase().replace(" ", "") + "@exemplo.test",
                "dataNascimento", "2000-01-01"), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
    }

    private Map<String, Object> payloadPublicacao(String slug) {
        Map<String, Object> payload = new java.util.HashMap<>();
        payload.put("slug", slug);
        payload.put("titulo", null);
        payload.put("apresentacao", null);
        payload.put("whatsappNumero", null);
        payload.put("whatsappMensagem", null);
        payload.put("mostrarValores", false);
        payload.put("emailContato", null);
        payload.put("telefoneContato", null);
        payload.put("instagramUrl", null);
        payload.put("modalidades", java.util.List.of());
        return payload;
    }
}
