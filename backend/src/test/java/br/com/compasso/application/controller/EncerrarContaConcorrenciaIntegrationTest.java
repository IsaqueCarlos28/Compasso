package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class EncerrarContaConcorrenciaIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoSpyBean
    private SessionRegistry sessionRegistry;

    @MockitoSpyBean
    private AlunoService alunoService;

    @MockitoSpyBean
    private ProfessorService professorService;

    @AfterEach
    void resetSpies() {
        org.mockito.Mockito.reset(sessionRegistry, alunoService, professorService);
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

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            // Encerramento aguarda o lock do usuário segurado pela transação de login.
            TimeUnit.MILLISECONDS.sleep(300);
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

            Future<?> fLogin = pool.submit(() -> {
                try {
                    resultadoLogin.set(postJson("/api/v1/auth/login",
                            Map.of("email", conta.email(), "senha", SENHA_PADRAO), csrfLogin, null).andReturn());
                } catch (Throwable t) {
                    erroLogin.set(t);
                }
            });

            TimeUnit.MILLISECONDS.sleep(300);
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

            TimeUnit.MILLISECONDS.sleep(300);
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

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEncerramento.csrf(), sessaoEncerramento.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            TimeUnit.MILLISECONDS.sleep(300);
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

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEnc.csrf(), sessaoEnc.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            TimeUnit.MILLISECONDS.sleep(300);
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

            TimeUnit.MILLISECONDS.sleep(300);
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
}
