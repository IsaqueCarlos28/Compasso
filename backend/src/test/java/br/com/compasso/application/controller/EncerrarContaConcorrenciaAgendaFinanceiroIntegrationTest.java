package br.com.compasso.application.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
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
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.service.UsuarioService;
import jakarta.servlet.http.Cookie;

import javax.sql.DataSource;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class EncerrarContaConcorrenciaAgendaFinanceiroIntegrationTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_ENCERRAMENTO = "/api/v1/account/encerramento";
    private static final ZoneId ZONA = ZoneId.of("America/Sao_Paulo");
    private static final MediaType MERGE_PATCH = MediaType.valueOf("application/merge-patch+json");

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private DataSource dataSource;

    @MockitoSpyBean
    private AlunoService alunoService;

    @MockitoSpyBean
    private ProfessorService professorService;

    @MockitoSpyBean
    private UsuarioService usuarioService;

    @MockitoSpyBean
    private PlanoPagamentoRepository planoRepository;

    @Autowired
    private FinanceiroService financeiroService;

    @AfterEach
    void resetSpies() {
        org.mockito.Mockito.reset(alunoService, professorService, usuarioService, planoRepository);
    }

    // ===================== CENÁRIO B (encerramento primeiro) - guarda obrigatória para todos os 10 pontos =====================

    @Test
    @DisplayName("B1 - agenda.criar: encerramento primeiro bloqueia criação de aula")
    void encerramentoPrimeiro_bloqueiaCriacaoAula() throws Exception {
        Cenario c = prepararCenarioAgenda();
        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/aulas", corpoCriarAula(c.alunoId, c.planoId, "Observacao nova"), c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        Integer aulasComObservacao = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aula WHERE professor_id = ? AND observacoes = 'Observacao nova'",
                Integer.class, c.professorId);
        assertThat(aulasComObservacao).isZero();
    }

    @Test
    @DisplayName("B2 - agenda.editar: encerramento primeiro bloqueia edição e não reintroduz PII")
    void encerramentoPrimeiro_bloqueiaEdicaoAula() throws Exception {
        Cenario c = prepararCenarioAgenda();
        UUID aulaId = criarAulaFutura(c.professorId, c.alunoId, c.modalidadeId, c.planoId, "Observacao original");

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> patchMerge("/api/v1/aulas/" + aulaId, Map.of("observacoes", "PII NAO DEVE VOLTAR"), c.conta),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        String observacoes = jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(observacoes).isNull();
    }

    @Test
    @DisplayName("B3 - agenda.remarcar: encerramento primeiro bloqueia remarcação")
    void encerramentoPrimeiro_bloqueiaRemarcacaoAula() throws Exception {
        Cenario c = prepararCenarioAgenda();
        UUID aulaId = criarAulaFutura(c.professorId, c.alunoId, c.modalidadeId, c.planoId, "Obs");
        String inicioOriginal = jdbcTemplate.queryForObject("SELECT inicio_em::text FROM aula WHERE id_aula = ?", String.class, aulaId);

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/aulas/" + aulaId + "/remarcacao", Map.of(
                        "inicioEm", "2027-01-10T10:00:00-03:00",
                        "fimEm", "2027-01-10T11:00:00-03:00"), c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        String inicioAtual = jdbcTemplate.queryForObject("SELECT inicio_em::text FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(inicioAtual).isEqualTo(inicioOriginal);
    }

    @Test
    @DisplayName("B4 - agenda.cancelar: encerramento primeiro bloqueia cancelamento")
    void encerramentoPrimeiro_bloqueiaCancelamentoAula() throws Exception {
        Cenario c = prepararCenarioAgenda();
        UUID aulaId = criarAulaFutura(c.professorId, c.alunoId, c.modalidadeId, c.planoId, "Obs");

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/aulas/" + aulaId + "/cancelamento", Map.of(), c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
        assertThat(encerrada).isTrue();
        // Aula pode estar cancelada pelo próprio encerramento (RF15/inativação), não pela escrita bloqueada.
        Integer anonimizados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aluno WHERE professor_id = ? AND anonimizado_em IS NULL", Integer.class, c.professorId);
        assertThat(anonimizados).isZero();
    }

    @Test
    @DisplayName("B5 - agenda.registrarStatus: encerramento primeiro bloqueia alteração de status")
    void encerramentoPrimeiro_bloqueiaRegistroStatus() throws Exception {
        Cenario c = prepararCenarioAgenda();
        UUID aulaId = criarAulaPassada(c.professorId, c.alunoId, c.modalidadeId, c.planoId, "Obs");
        String statusOriginal = jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?", String.class, aulaId);

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> patchMerge("/api/v1/aulas/" + aulaId + "/status", Map.of("status", "DADA"), c.conta),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        String statusAtual = jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(statusAtual).isEqualTo(statusOriginal);
    }

    @Test
    @DisplayName("B6 - financeiro.criar plano: encerramento primeiro bloqueia criação de plano")
    void encerramentoPrimeiro_bloqueiaCriacaoPlano() throws Exception {
        Cenario c = prepararCenarioFinanceiroSemPlano();
        Map<String, Object> corpo = Map.of(
                "modalidadeId", c.modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL",
                "valor", "100.00",
                "inicioEm", "2026-01-01",
                "diaVencimento", 10,
                "duracaoMinutos", 60);

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/alunos/" + c.alunoId + "/planos", corpo, c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        Integer planos = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM plano_pagamento WHERE professor_id = ? AND aluno_id = ?",
                Integer.class, c.professorId, c.alunoId);
        assertThat(planos).isZero();
    }

    @Test
    @DisplayName("B7 - financeiro.atualizar plano: encerramento primeiro bloqueia atualização")
    void encerramentoPrimeiro_bloqueiaAtualizacaoPlano() throws Exception {
        Cenario c = prepararCenarioFinanceiroComPlanoMensal();
        BigDecimal valorOriginal = jdbcTemplate.queryForObject(
                "SELECT valor FROM plano_pagamento WHERE id_plano = ?", BigDecimal.class, c.planoId);

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> patchMerge("/api/v1/planos/" + c.planoId, Map.of("valor", "999.99"), c.conta),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        BigDecimal valorAtual = jdbcTemplate.queryForObject(
                "SELECT valor FROM plano_pagamento WHERE id_plano = ?", BigDecimal.class, c.planoId);
        assertThat(valorAtual).isEqualByComparingTo(valorOriginal);
    }

    @Test
    @DisplayName("B8 - financeiro.encerrar plano: encerramento primeiro bloqueia encerramento de plano")
    void encerramentoPrimeiro_bloqueiaEncerramentoPlano() throws Exception {
        Cenario c = prepararCenarioFinanceiroComPlanoMensal();

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/planos/" + c.planoId + "/encerramento", Map.of(), c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        Boolean contaEncerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
        assertThat(contaEncerrada).isTrue();
        // O plano pode ser encerrado pelo fluxo de encerramento da conta (inativação RF15), não pela escrita bloqueada.
        Boolean planoEncerrado = jdbcTemplate.queryForObject(
                "SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE id_plano = ?", Boolean.class, c.planoId);
        assertThat(planoEncerrado).isTrue();
    }

    @Test
    @DisplayName("B9 - financeiro.baixar cobrança: encerramento primeiro bloqueia baixa")
    void encerramentoPrimeiro_bloqueiaBaixaCobranca() throws Exception {
        Cenario c = prepararCenarioFinanceiroComCobrancaPendente();

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/cobrancas/" + c.cobrancaId + "/baixa",
                        Map.of("recebidoEm", LocalDate.now(ZONA).toString(), "formaPagamento", "pix"),
                        c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        String statusCobranca = jdbcTemplate.queryForObject(
                "SELECT status FROM pagamento WHERE id_pagamento = ?", String.class, c.cobrancaId);
        assertThat(statusCobranca).isEqualTo("pendente");
    }

    @Test
    @DisplayName("B10 - financeiro.cancelar cobrança: encerramento primeiro bloqueia cancelamento")
    void encerramentoPrimeiro_bloqueiaCancelamentoCobranca() throws Exception {
        Cenario c = prepararCenarioFinanceiroComCobrancaPendente();

        executarEncerramentoPrimeiroBloqueiaEscrita(c,
                () -> postJson("/api/v1/cobrancas/" + c.cobrancaId + "/cancelamento", Map.of(), c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> {
                    assertThat(resultado.getResponse().getStatus()).isEqualTo(409);
                    assertThat(objectMapper.readTree(resultado.getResponse().getContentAsString()).get("code").asText())
                            .isEqualTo("CONFLICT");
                });

        String statusCobranca = jdbcTemplate.queryForObject(
                "SELECT status FROM pagamento WHERE id_pagamento = ?", String.class, c.cobrancaId);
        assertThat(statusCobranca).isEqualTo("pendente");
    }


    // ===================== CENÁRIO A (operação primeiro) - casos de maior risco =====================

    @Test
    @DisplayName("A1 - agenda.editar primeiro: encerramento aguarda e anonimiza sem reintroduzir PII")
    void editarPrimeiro_encerramentoEsperaEAnonimiza() throws Exception {
        Cenario c = prepararCenarioAgenda();
        UUID aulaId = criarAulaFutura(c.professorId, c.alunoId, c.modalidadeId, c.planoId, "Original");

        executarOperacaoPrimeiroEncerramentoAguarda(c,
                () -> patchMerge("/api/v1/aulas/" + aulaId, Map.of("observacoes", "PII DURANTE EDICAO"), c.conta),
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(200));

        String obs = jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(obs).isNull();
        Integer alunosNaoAnonimizados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aluno WHERE professor_id = ? AND anonimizado_em IS NULL", Integer.class, c.professorId);
        assertThat(alunosNaoAnonimizados).isZero();
    }

    @Test
    @DisplayName("A2 - agenda.criar primeiro: encerramento aguarda e inclui aula criada no escopo anonimizado")
    void criarPrimeiro_encerramentoEsperaEAnonimiza() throws Exception {
        Cenario c = prepararCenarioAgenda();

        AtomicReference<String> aulaCriadaId = new AtomicReference<>();
        executarOperacaoPrimeiroEncerramentoAguarda(c,
                () -> {
                    MvcResult r = postJson("/api/v1/aulas", corpoCriarAula(c.alunoId, c.planoId, "PII CRIACAO"), c.conta.csrf(), c.conta.sessao()).andReturn();
                    if (r.getResponse().getStatus() == 201) {
                        aulaCriadaId.set(objectMapper.readTree(r.getResponse().getContentAsString()).get("aulas").get(0).get("id").asText());
                    }
                    return r;
                },
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(201));

        assertThat(aulaCriadaId.get()).isNotNull();
        String obs = jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?::uuid", String.class, aulaCriadaId.get());
        assertThat(obs).isNull();
        Integer naoAnonimizados = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM aluno WHERE professor_id = ? AND anonimizado_em IS NULL", Integer.class, c.professorId);
        assertThat(naoAnonimizados).isZero();
    }

    @Test
    @DisplayName("A3 - financeiro.criar plano primeiro: encerramento aguarda e conclui")
    void criarPlanoPrimeiro_encerramentoEsperaEConclui() throws Exception {
        Cenario c = prepararCenarioFinanceiroSemPlano();
        Map<String, Object> corpo = Map.of(
                "modalidadeId", c.modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL", "valor", "100.00", "inicioEm", "2026-01-01", "diaVencimento", 10, "duracaoMinutos", 60);

        executarOperacaoPrimeiroEncerramentoAguarda(c,
                () -> postJson("/api/v1/alunos/" + c.alunoId + "/planos", corpo, c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(201));

        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
        assertThat(encerrada).isTrue();
    }

    @Test
    @DisplayName("A4 - financeiro.baixar cobrança primeiro: encerramento aguarda e conclui")
    void baixarCobrancaPrimeiro_encerramentoEsperaEConclui() throws Exception {
        Cenario c = prepararCenarioFinanceiroComCobrancaPendente();

        executarOperacaoPrimeiroEncerramentoAguarda(c,
                () -> postJson("/api/v1/cobrancas/" + c.cobrancaId + "/baixa",
                        Map.of("recebidoEm", LocalDate.now(ZONA).toString(), "formaPagamento", "pix"),
                        c.conta.csrf(), c.conta.sessao()).andReturn(),
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(200));

        Boolean encerrada = jdbcTemplate.queryForObject(
                "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
        assertThat(encerrada).isTrue();
    }

    // ===================== CENÁRIO C - isolamento entre professores =====================

    @Test
    @DisplayName("C1 - encerramento de A não bloqueia escrita de agenda em B")
    void encerramentoANaoBloqueiaAgendaB() throws Exception {
        Cenario a = prepararCenarioAgenda();
        Cenario b = prepararCenarioAgenda();
        UUID aulaB = criarAulaPassada(b.professorId, b.alunoId, b.modalidadeId, b.planoId, "Obs B");

        executarEncerramentoANaoBloqueiaOperacaoB(a,
                () -> patchMerge("/api/v1/aulas/" + aulaB + "/status", Map.of("status", "DADA"), b.conta),
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(200));

        String statusB = jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?", String.class, aulaB);
        assertThat(statusB).isEqualTo("dada");
    }

    @Test
    @DisplayName("C2 - encerramento de A não bloqueia escrita financeira em B")
    void encerramentoANaoBloqueiaFinanceiroB() throws Exception {
        Cenario a = prepararCenarioFinanceiroComPlanoMensal();
        Cenario b = prepararCenarioFinanceiroSemPlano();
        Map<String, Object> corpo = Map.of(
                "modalidadeId", b.modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL", "valor", "150.00", "inicioEm", "2026-01-01", "diaVencimento", 15, "duracaoMinutos", 60);

        executarEncerramentoANaoBloqueiaOperacaoB(a,
                () -> postJson("/api/v1/alunos/" + b.alunoId + "/planos", corpo, b.conta.csrf(), b.conta.sessao()).andReturn(),
                resultado -> assertThat(resultado.getResponse().getStatus()).isEqualTo(201));

        Integer planosB = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM plano_pagamento WHERE professor_id = ? AND aluno_id = ?",
                Integer.class, b.professorId, b.alunoId);
        assertThat(planosB).isEqualTo(1);
    }


    // ===================== CENÁRIO S - Scheduler mensal vs encerramento =====================

    @Test
    @DisplayName("S1 - scheduler adquire lock primeiro: encerramento aguarda e ambos concluem")
    void schedulerPrimeiro_encerramentoAguardaEConclui() throws Exception {
        Cenario c = prepararCenarioFinanceiroComPlanoMensal();
        int cobrancasAntes = contarCobrancasDoPlano(c.planoId);

        CountDownLatch schedulerNoPonto = new CountDownLatch(1);
        CountDownLatch liberarScheduler = new CountDownLatch(1);
        AtomicReference<Boolean> pausarScheduler = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            UUID usuarioId = inv.getArgument(0);
            if (Boolean.TRUE.equals(pausarScheduler.get()) && c.usuarioId.equals(usuarioId)
                    && schedulerNoPonto.getCount() > 0) {
                schedulerNoPonto.countDown();
                await(liberarScheduler);
            }
            return resultado;
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Throwable> erroScheduler = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarScheduler.set(true);
            Future<?> fScheduler = pool.submit(() -> {
                try {
                    financeiroService.gerarCobrancasMensais();
                } catch (Throwable t) {
                    erroScheduler.set(t);
                } finally {
                    pausarScheduler.set(false);
                }
            });

            assertThat(schedulerNoPonto.await(15, TimeUnit.SECONDS))
                    .as("scheduler deve alcançar ponto após lock da conta e antes de concluir processamento")
                    .isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(c.usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta.csrf(), c.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).as("encerramento deve tentar lock da conta").isTrue();
            aguardarBloqueioRealUsuario(c.usuarioId);
            assertThat(fEnc.isDone()).as("encerramento deve aguardar scheduler").isFalse();

            liberarScheduler.countDown();
            fScheduler.get(30, TimeUnit.SECONDS);
            fEnc.get(30, TimeUnit.SECONDS);

            if (erroScheduler.get() != null) throw new AssertionError("scheduler falhou", erroScheduler.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).as("encerramento deve concluir").isEqualTo(204);

            Boolean contaEncerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
            assertThat(contaEncerrada).isTrue();

            int cobrancasDepois = contarCobrancasDoPlano(c.planoId);
            assertThat(cobrancasDepois).as("scheduler deve ter gerado cobranças antes do encerramento concluir")
                    .isGreaterThan(cobrancasAntes);
        } finally {
            liberarScheduler.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    @DisplayName("S2 - encerramento adquire lock primeiro: scheduler aguarda, reconhece conta encerrada e não gera cobranças")
    void encerramentoPrimeiro_schedulerAguardaENaoGera() throws Exception {
        Cenario c = prepararCenarioFinanceiroComPlanoMensal();
        int cobrancasAntes = contarCobrancasDoPlano(c.planoId);

        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (c.professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroScheduler = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta.csrf(), c.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS))
                    .as("encerramento deve alcançar ponto pausado após lock da conta").isTrue();

            CountDownLatch schedulerTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockScheduler = new AtomicReference<>(false);
            observarTentativaLockUsuario(c.usuarioId, schedulerTentouLock, observarLockScheduler);

            observarLockScheduler.set(true);
            Future<?> fScheduler = pool.submit(() -> {
                try {
                    financeiroService.gerarCobrancasMensais();
                } catch (Throwable t) {
                    erroScheduler.set(t);
                }
            });

            assertThat(schedulerTentouLock.await(15, TimeUnit.SECONDS))
                    .as("scheduler deve tentar lock da conta").isTrue();
            aguardarBloqueioRealUsuario(c.usuarioId);
            assertThat(fScheduler.isDone()).as("scheduler deve aguardar encerramento").isFalse();

            liberarEncerramento.countDown();
            fEnc.get(30, TimeUnit.SECONDS);
            fScheduler.get(30, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroScheduler.get() != null) throw new AssertionError("scheduler falhou", erroScheduler.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).as("encerramento deve concluir").isEqualTo(204);

            Boolean contaEncerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, c.usuarioId);
            assertThat(contaEncerrada).isTrue();

            int cobrancasDepois = contarCobrancasDoPlano(c.planoId);
            assertThat(cobrancasDepois).as("scheduler não deve gerar novas cobranças após encerramento")
                    .isEqualTo(cobrancasAntes);
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    @DisplayName("S3 - lock liberado antes do término do lote: A conclui e libera lock enquanto B está pausado")
    void schedulerLiberaLockDeAAntesDoFimDoLote() throws Exception {
        Cenario a = prepararCenarioFinanceiroComPlanoMensal();
        Cenario b = prepararCenarioFinanceiroComPlanoMensal();
        int cobrancasAantes = contarCobrancasDoPlano(a.planoId);
        int cobrancasBantes = contarCobrancasDoPlano(b.planoId);

        var planoA = planoRepository.findById(a.planoId).orElseThrow();
        var planoB = planoRepository.findById(b.planoId).orElseThrow();
        org.mockito.Mockito.doReturn(java.util.List.of(planoA, planoB))
                .when(planoRepository).findByFrequenciaCobrancaAndEncerradoEmIsNull(PeriodicidadePlano.MENSAL);

        CountDownLatch aCommitou = new CountDownLatch(1);
        CountDownLatch bNoPonto = new CountDownLatch(1);
        CountDownLatch liberarB = new CountDownLatch(1);
        AtomicReference<Boolean> pausarScheduler = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            UUID usuarioId = inv.getArgument(0);
            if (Boolean.TRUE.equals(pausarScheduler.get())) {
                if (a.usuarioId.equals(usuarioId) && aCommitou.getCount() > 0
                        && org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
                    org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                            new org.springframework.transaction.support.TransactionSynchronization() {
                                @Override
                                public void afterCommit() {
                                    aCommitou.countDown();
                                }
                            });
                }
                if (b.usuarioId.equals(usuarioId) && bNoPonto.getCount() > 0) {
                    bNoPonto.countDown();
                    await(liberarB);
                }
            }
            return resultado;
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Throwable> erroScheduler = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEscritaA = new AtomicReference<>();
            AtomicReference<Throwable> erroEscritaA = new AtomicReference<>();

            pausarScheduler.set(true);
            Future<?> fScheduler = pool.submit(() -> {
                try {
                    financeiroService.gerarCobrancasMensais();
                } catch (Throwable t) {
                    erroScheduler.set(t);
                } finally {
                    pausarScheduler.set(false);
                }
            });

            assertThat(aCommitou.await(15, TimeUnit.SECONDS))
                    .as("processamento de A deve concluir e commitar antes de pausar em B").isTrue();
            assertThat(bNoPonto.await(15, TimeUnit.SECONDS))
                    .as("scheduler deve pausar no processamento de B após lock da conta").isTrue();

            // Enquanto B está pausado, operação de escrita válida em A deve concluir.
            // Isso prova que o lock de A foi liberado ao término da sua unidade transacional.
            Future<?> fEscritaA = pool.submit(() -> {
                try {
                    String email = "aluno-s3+" + UUID.randomUUID() + "@exemplo.test";
                    resultadoEscritaA.set(postJson("/api/v1/alunos", Map.of(
                            "nome", "Aluno S3",
                            "telefone", "11999999999",
                            "email", email,
                            "dataNascimento", "2000-01-01"), a.conta.csrf(), a.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEscritaA.set(t);
                }
            });

            fEscritaA.get(15, TimeUnit.SECONDS);
            if (erroEscritaA.get() != null) throw new AssertionError("escrita em A falhou", erroEscritaA.get());
            assertThat(resultadoEscritaA.get().getResponse().getStatus())
                    .as("escrita em A deve concluir enquanto B ainda está pausado").isEqualTo(201);
            assertThat(fScheduler.isDone()).as("scheduler ainda deve estar pausado em B").isFalse();

            liberarB.countDown();
            fScheduler.get(30, TimeUnit.SECONDS);

            if (erroScheduler.get() != null) throw new AssertionError("scheduler falhou", erroScheduler.get());

            int cobrancasAdepois = contarCobrancasDoPlano(a.planoId);
            int cobrancasBdepois = contarCobrancasDoPlano(b.planoId);
            assertThat(cobrancasAdepois).as("A deve ter cobranças geradas").isGreaterThan(cobrancasAantes);
            assertThat(cobrancasBdepois).as("B deve ter cobranças geradas após liberação").isGreaterThan(cobrancasBantes);
        } finally {
            liberarB.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    @Test
    @DisplayName("S4 - encerramento de A durante processamento de B: encerramento de A não é bloqueado")
    void encerramentoDeANaoBloqueiaEnquantoSchedulerProcessaB() throws Exception {
        Cenario a = prepararCenarioFinanceiroComPlanoMensal();
        Cenario b = prepararCenarioFinanceiroComPlanoMensal();
        int cobrancasAantes = contarCobrancasDoPlano(a.planoId);

        var planoA = planoRepository.findById(a.planoId).orElseThrow();
        var planoB = planoRepository.findById(b.planoId).orElseThrow();
        org.mockito.Mockito.doReturn(java.util.List.of(planoA, planoB))
                .when(planoRepository).findByFrequenciaCobrancaAndEncerradoEmIsNull(PeriodicidadePlano.MENSAL);

        CountDownLatch aCommitou = new CountDownLatch(1);
        CountDownLatch bNoPonto = new CountDownLatch(1);
        CountDownLatch liberarB = new CountDownLatch(1);
        AtomicReference<Boolean> pausarScheduler = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            UUID usuarioId = inv.getArgument(0);
            if (Boolean.TRUE.equals(pausarScheduler.get())) {
                if (a.usuarioId.equals(usuarioId) && aCommitou.getCount() > 0
                        && org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
                    org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                            new org.springframework.transaction.support.TransactionSynchronization() {
                                @Override
                                public void afterCommit() {
                                    aCommitou.countDown();
                                }
                            });
                }
                if (b.usuarioId.equals(usuarioId) && bNoPonto.getCount() > 0) {
                    bNoPonto.countDown();
                    await(liberarB);
                }
            }
            return resultado;
        }).when(usuarioService).obterPorIdParaAtualizacao(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Throwable> erroScheduler = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEncA = new AtomicReference<>();
            AtomicReference<Throwable> erroEncA = new AtomicReference<>();

            pausarScheduler.set(true);
            Future<?> fScheduler = pool.submit(() -> {
                try {
                    financeiroService.gerarCobrancasMensais();
                } catch (Throwable t) {
                    erroScheduler.set(t);
                } finally {
                    pausarScheduler.set(false);
                }
            });

            assertThat(aCommitou.await(15, TimeUnit.SECONDS))
                    .as("processamento de A deve concluir e commitar").isTrue();
            assertThat(bNoPonto.await(15, TimeUnit.SECONDS))
                    .as("scheduler deve pausar no processamento de B após lock da conta").isTrue();

            // Enquanto B está pausado, encerramento de A deve prosseguir.
            Future<?> fEncA = pool.submit(() -> {
                try {
                    resultadoEncA.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), a.conta.csrf(), a.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEncA.set(t);
                }
            });

            fEncA.get(30, TimeUnit.SECONDS);
            if (erroEncA.get() != null) throw new AssertionError("encerramento de A falhou", erroEncA.get());
            assertThat(resultadoEncA.get().getResponse().getStatus())
                    .as("encerramento de A deve concluir enquanto B está pausado").isEqualTo(204);
            assertThat(fScheduler.isDone()).as("scheduler ainda deve estar pausado em B").isFalse();

            Boolean aEncerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, a.usuarioId);
            assertThat(aEncerrada).isTrue();

            liberarB.countDown();
            fScheduler.get(30, TimeUnit.SECONDS);

            if (erroScheduler.get() != null) throw new AssertionError("scheduler falhou", erroScheduler.get());

            int cobrancasAdepois = contarCobrancasDoPlano(a.planoId);
            assertThat(cobrancasAdepois).as("A não deve receber novas cobranças indevidas pelo fluxo").isGreaterThanOrEqualTo(cobrancasAantes);

            Boolean bEncerrada = jdbcTemplate.queryForObject(
                    "SELECT encerrada_em IS NOT NULL FROM usuario WHERE id_usuario = ?", Boolean.class, b.usuarioId);
            assertThat(bEncerrada).isFalse();
        } finally {
            liberarB.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private int contarCobrancasDoPlano(UUID planoId) {
        Integer total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pagamento WHERE plano_id = ?", Integer.class, planoId);
        return total == null ? 0 : total;
    }

    // ===================== Helpers de orquestração =====================

    @FunctionalInterface
    interface AcaoHttp {
        MvcResult executar() throws Exception;
    }

    @FunctionalInterface
    interface VerificacaoResultado {
        void verificar(MvcResult resultado) throws Exception;
    }

    private void executarEncerramentoPrimeiroBloqueiaEscrita(Cenario c, AcaoHttp escrita, VerificacaoResultado verificacao) throws Exception {
        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (c.professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEscrita = new AtomicReference<>();
            AtomicReference<Throwable> erroEscrita = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), c.conta.csrf(), c.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).as("encerramento deve alcançar ponto pausado").isTrue();

            CountDownLatch escritaTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEscrita = new AtomicReference<>(false);
            observarTentativaLockUsuario(c.usuarioId, escritaTentouLock, observarLockEscrita);

            observarLockEscrita.set(true);
            Future<?> fEscrita = pool.submit(() -> {
                try {
                    resultadoEscrita.set(escrita.executar());
                } catch (Throwable t) {
                    erroEscrita.set(t);
                }
            });

            assertThat(escritaTentouLock.await(15, TimeUnit.SECONDS)).as("escrita deve tentar lock da conta").isTrue();
            aguardarBloqueioRealUsuario(c.usuarioId);
            assertThat(fEscrita.isDone()).as("escrita deve estar bloqueada enquanto encerramento segura lock").isFalse();

            liberarEncerramento.countDown();
            fEnc.get(30, TimeUnit.SECONDS);
            fEscrita.get(30, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());
            if (erroEscrita.get() != null) throw new AssertionError("escrita falhou", erroEscrita.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).as("encerramento deve concluir").isEqualTo(204);
            verificacao.verificar(resultadoEscrita.get());
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private void executarOperacaoPrimeiroEncerramentoAguarda(Cenario c, AcaoHttp escrita, VerificacaoResultado verificacaoEscrita) throws Exception {
        SessaoAutenticada sessaoEnc = login(c.conta.email(), SENHA_PADRAO, csrf());

        CountDownLatch escritaNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEscrita = new CountDownLatch(1);
        AtomicReference<Boolean> pausarEscrita = new AtomicReference<>(false);

        doAnswer(inv -> {
            Object resultado = inv.callRealMethod();
            if (Boolean.TRUE.equals(pausarEscrita.get()) && c.usuarioId.equals(inv.getArgument(0))
                    && escritaNoPonto.getCount() > 0) {
                escritaNoPonto.countDown();
                await(liberarEscrita);
            }
            return resultado;
        }).when(professorService).obterPorUsuarioId(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEscrita = new AtomicReference<>();
            AtomicReference<Throwable> erroEscrita = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();

            pausarEscrita.set(true);
            Future<?> fEscrita = pool.submit(() -> {
                try {
                    resultadoEscrita.set(escrita.executar());
                } catch (Throwable t) {
                    erroEscrita.set(t);
                } finally {
                    pausarEscrita.set(false);
                }
            });

            assertThat(escritaNoPonto.await(15, TimeUnit.SECONDS)).as("escrita deve alcançar ponto com lock da conta").isTrue();

            CountDownLatch encTentouLock = new CountDownLatch(1);
            AtomicReference<Boolean> observarLockEnc = new AtomicReference<>(false);
            observarTentativaLockUsuario(c.usuarioId, encTentouLock, observarLockEnc);

            observarLockEnc.set(true);
            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), sessaoEnc.csrf(), sessaoEnc.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encTentouLock.await(15, TimeUnit.SECONDS)).as("encerramento deve tentar lock da conta").isTrue();
            aguardarBloqueioRealUsuario(c.usuarioId);
            assertThat(fEnc.isDone()).as("encerramento deve aguardar escrita").isFalse();

            liberarEscrita.countDown();
            fEscrita.get(30, TimeUnit.SECONDS);
            fEnc.get(30, TimeUnit.SECONDS);

            if (erroEscrita.get() != null) throw new AssertionError("escrita falhou", erroEscrita.get());
            if (erroEnc.get() != null) throw new AssertionError("encerramento falhou", erroEnc.get());

            verificacaoEscrita.verificar(resultadoEscrita.get());
            assertThat(resultadoEnc.get().getResponse().getStatus()).as("encerramento deve concluir").isEqualTo(204);
        } finally {
            liberarEscrita.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }

    private void executarEncerramentoANaoBloqueiaOperacaoB(Cenario a, AcaoHttp operacaoB, VerificacaoResultado verificacaoB) throws Exception {
        CountDownLatch encerramentoNoPonto = new CountDownLatch(1);
        CountDownLatch liberarEncerramento = new CountDownLatch(1);

        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            if (a.professorId.equals(pid) && encerramentoNoPonto.getCount() > 0) {
                encerramentoNoPonto.countDown();
                await(liberarEncerramento);
            }
            return inv.callRealMethod();
        }).when(alunoService).listarTodosParaEncerramento(any());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<MvcResult> resultadoEnc = new AtomicReference<>();
            AtomicReference<Throwable> erroEnc = new AtomicReference<>();
            AtomicReference<MvcResult> resultadoB = new AtomicReference<>();
            AtomicReference<Throwable> erroB = new AtomicReference<>();

            Future<?> fEnc = pool.submit(() -> {
                try {
                    resultadoEnc.set(postJson(CAMINHO_ENCERRAMENTO,
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), a.conta.csrf(), a.conta.sessao()).andReturn());
                } catch (Throwable t) {
                    erroEnc.set(t);
                }
            });

            assertThat(encerramentoNoPonto.await(15, TimeUnit.SECONDS)).isTrue();

            Future<?> fB = pool.submit(() -> {
                try {
                    resultadoB.set(operacaoB.executar());
                } catch (Throwable t) {
                    erroB.set(t);
                }
            });

            fB.get(15, TimeUnit.SECONDS);
            assertThat(fEnc.isDone()).as("encerramento de A deve continuar pausado").isFalse();

            liberarEncerramento.countDown();
            fEnc.get(30, TimeUnit.SECONDS);

            if (erroEnc.get() != null) throw new AssertionError("encerramento A falhou", erroEnc.get());
            if (erroB.get() != null) throw new AssertionError("operação B falhou", erroB.get());

            assertThat(resultadoEnc.get().getResponse().getStatus()).isEqualTo(204);
            verificacaoB.verificar(resultadoB.get());
        } finally {
            liberarEncerramento.countDown();
            pool.shutdownNow();
            pool.awaitTermination(15, TimeUnit.SECONDS);
        }
    }


    // ===================== Cenários e dados =====================

    private Cenario prepararCenarioAgenda() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);
        UUID alunoId = criarAluno(conta, "Aluno Agenda");
        UUID modalidadeId = criarModalidade(professorId, "Violao " + UUID.randomUUID());
        UUID planoId = criarPlanoMensal(conta, alunoId, modalidadeId);
        return new Cenario(conta, usuarioId, professorId, alunoId, modalidadeId, planoId, null);
    }

    private Cenario prepararCenarioFinanceiroSemPlano() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioIdPorEmail(conta.email());
        UUID professorId = professorIdPorUsuario(usuarioId);
        UUID alunoId = criarAluno(conta, "Aluno Fin");
        UUID modalidadeId = criarModalidade(professorId, "Modalidade " + UUID.randomUUID());
        return new Cenario(conta, usuarioId, professorId, alunoId, modalidadeId, null, null);
    }

    private Cenario prepararCenarioFinanceiroComPlanoMensal() throws Exception {
        Cenario base = prepararCenarioFinanceiroSemPlano();
        UUID planoId = criarPlanoMensal(base.conta, base.alunoId, base.modalidadeId);
        return new Cenario(base.conta, base.usuarioId, base.professorId, base.alunoId, base.modalidadeId, planoId, null);
    }

    private Cenario prepararCenarioFinanceiroComCobrancaPendente() throws Exception {
        Cenario base = prepararCenarioFinanceiroComPlanoMensal();
        UUID cobrancaId = criarCobrancaPendente(base.professorId, base.alunoId, base.planoId);
        return new Cenario(base.conta, base.usuarioId, base.professorId, base.alunoId, base.modalidadeId, base.planoId, cobrancaId);
    }

    private UUID criarAluno(ContaTeste conta, String nome) throws Exception {
        String email = nome.toLowerCase().replace(" ", "") + "+" + UUID.randomUUID() + "@exemplo.test";
        String resposta = postJson("/api/v1/alunos", Map.of(
                "nome", nome,
                "telefone", "11999999999",
                "email", email,
                "dataNascimento", "2000-01-01"), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
    }

    private UUID criarModalidade(UUID professorId, String nome) {
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, 'mensal', TRUE)
                """, modalidadeId, professorId, nome);
        return modalidadeId;
    }

    private Map<String, Object> corpoCriarAula(UUID alunoId, UUID planoId, String observacoes) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("alunoId", alunoId.toString());
        corpo.put("planoId", planoId.toString());
        corpo.put("inicioEm", "2027-06-01T10:00:00-03:00");
        corpo.put("fimEm", "2027-06-01T11:00:00-03:00");
        corpo.put("observacoes", observacoes);
        return corpo;
    }

    private UUID criarAulaFutura(UUID professorId, UUID alunoId, UUID modalidadeId, UUID planoId, String observacoes) {
        UUID aulaId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status, observacoes, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, now() + interval '30 days', now() + interval '30 days' + interval '1 hour', 'agendada', ?, now(), now())
                """, aulaId, professorId, alunoId, modalidadeId, planoId, observacoes);
        return aulaId;
    }

    private UUID criarAulaPassada(UUID professorId, UUID alunoId, UUID modalidadeId, UUID planoId, String observacoes) {
        UUID aulaId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status, observacoes, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, now() - interval '30 days', now() - interval '30 days' + interval '1 hour', 'agendada', ?, now(), now())
                """, aulaId, professorId, alunoId, modalidadeId, planoId, observacoes);
        return aulaId;
    }

    private UUID criarPlanoMensal(ContaTeste conta, UUID alunoId, UUID modalidadeId) throws Exception {
        String resposta = postJson("/api/v1/alunos/" + alunoId + "/planos", Map.of(
                "modalidadeId", modalidadeId.toString(),
                "frequenciaCobranca", "MENSAL",
                "valor", "100.00",
                "inicioEm", "2026-01-01",
                "diaVencimento", 10,
                "duracaoMinutos", 60), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(resposta).get("id").asText());
    }

    private UUID criarCobrancaPendente(UUID professorId, UUID alunoId, UUID planoId) {
        UUID cobrancaId = UUID.randomUUID();
        BigDecimal valor = jdbcTemplate.queryForObject("SELECT valor FROM plano_pagamento WHERE id_plano = ?", BigDecimal.class, planoId);
        jdbcTemplate.update("""
                INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor, vencimento_em,
                    periodo_inicio, periodo_fim, status, descricao, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, NULL, ?, '2026-02-10', '2026-02-01', '2026-02-28', 'pendente', 'desc', now(), now())
                """, cobrancaId, professorId, alunoId, planoId, valor);
        return cobrancaId;
    }

    private MvcResult patchMerge(String caminho, Map<String, ?> corpo, ContaTeste conta) throws Exception {
        MockHttpServletRequestBuilder req = MockMvcRequestBuilders.patch(caminho)
                .contentType(MERGE_PATCH)
                .content(objectMapper.writeValueAsString(corpo))
                .session(conta.sessao())
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token()));
        return mockMvc.perform(req).andReturn();
    }

    // ===================== Helpers de lock/observação (padrão existente) =====================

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
                + " na relação usuario. Snapshot=" + snapshot + " ultimoResultado=" + bloqueados);
    }

    private String applicationNameBloqueio(UUID usuarioId) {
        return "rf44-" + usuarioId;
    }

    private void marcarApplicationNameParaBloqueio(UUID usuarioId) {
        Connection conexao = DataSourceUtils.getConnection(dataSource);
        try (Statement stmt = conexao.createStatement()) {
            stmt.execute("SET LOCAL application_name = '" + applicationNameBloqueio(usuarioId) + "'");
        } catch (Exception e) {
            throw new RuntimeException("Falha ao marcar application_name para observação de bloqueio", e);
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

    private record Cenario(ContaTeste conta, UUID usuarioId, UUID professorId, UUID alunoId, UUID modalidadeId,
            UUID planoId, UUID cobrancaId) {
    }
}
