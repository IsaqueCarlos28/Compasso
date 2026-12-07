package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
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
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.financeiro.service.GeracaoCobrancaService;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AlunoInativacaoIntegrationTest extends AbstractAgendaIntegrationTest {

    @Autowired
    private GeracaoCobrancaService geracaoCobrancaService;

    @MockitoSpyBean
    private AlunoService alunoServiceSpy;

    @MockitoSpyBean
    private FinanceiroService financeiroServiceSpy;

    @AfterEach
    void restaurarSpies() {
        doCallRealMethod().when(alunoServiceSpy).inativar(any());
        doCallRealMethod().when(financeiroServiceSpy).encerrarPlanoAtivoParaInativacao(any(), any(), any());
        doCallRealMethod().when(financeiroServiceSpy).cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), anyList());
    }

    @Test
    void inativacaoCancelaAulasFuturasECobrancasElegiveisPreservandoHistorico() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        JsonNode aluno = criarAluno(conta, "Aluno Inativacao");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode aulaFutura = json(criacao).get("aulas").get(0);
        UUID aulaFuturaId = UUID.fromString(aulaFutura.get("id").asText());

        MvcResult criacaoPassada = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 5), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 5), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        UUID aulaPassadaId = UUID.fromString(json(criacaoPassada).get("aulas").get(0).get("id").asText());
        UUID cobrancaPassadaId = cobrancaDaAula(aulaPassadaId).orElseThrow().id();
        baixarCobranca(conta, cobrancaPassadaId, LocalDate.of(2026, 3, 6));

        MvcResult criacaoFuturaPaga = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 25), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 25), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        UUID aulaFuturaPagaId = UUID.fromString(json(criacaoFuturaPaga).get("aulas").get(0).get("id").asText());
        UUID cobrancaFuturaPagaId = cobrancaDaAula(aulaFuturaPagaId).orElseThrow().id();
        baixarCobranca(conta, cobrancaFuturaPagaId, LocalDate.of(2026, 3, 10));

        getJson("/api/v1/alunos/" + alunoId + "/inativacao/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aulasFuturas").value(2))
                .andExpect(jsonPath("$.cobrancasPendentesCancelaveis").value(1))
                .andExpect(jsonPath("$.cobrancasPagasRelacionadas").value(1));

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alunoId").value(alunoId.toString()))
                .andExpect(jsonPath("$.aulasCanceladas").value(2))
                .andExpect(jsonPath("$.cobrancasCanceladas").value(1));

        assertThat(statusAulaNoBanco(aulaFuturaId)).isEqualTo("cancelada");
        assertThat(statusAulaNoBanco(aulaFuturaPagaId)).isEqualTo("cancelada");
        assertThat(statusAulaNoBanco(aulaPassadaId)).isEqualTo("agendada");

        assertThat(cobrancaDaAula(aulaFuturaId).orElseThrow().status()).isEqualTo("cancelado");
        assertThat(cobrancaDaAula(aulaFuturaPagaId).orElseThrow().status()).isEqualTo("pago");
        assertThat(cobrancaDaAula(aulaPassadaId).orElseThrow().status()).isEqualTo("pago");

        assertThat(jdbcTemplate.queryForObject("SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE aluno_id = ? AND professor_id = ? AND encerrado_em IS NOT NULL", Boolean.class, alunoId, professorId)).isTrue();
        assertThat(jdbcTemplate.queryForObject("SELECT ativo FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isFalse();

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.content[0].modalidadeNome").value("Piano"));
    }

    @Test
    void inativacaoPreservaCobrancaMensalPendenteNaoVinculadaAAula() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Teclado");
        JsonNode aluno = criarAluno(conta, "Aluno Mensal");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        // Plano mensal encerrado com cobrança pendente sem aula_id (deve ser preservada).
        UUID planoMensalId = criarPlanoMensal(conta, alunoId, modalidadeId, "2026-02-01", 10, new BigDecimal("300.00"));
        UUID cobrancaMensalId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, aula_id, valor, vencimento_em,
                                       periodo_inicio, periodo_fim, data_pagamento, status, forma_pagamento, descricao, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, NULL, 'pendente', NULL, 'Mensalidade', now(), now())
                """, cobrancaMensalId, professorId, alunoId, planoMensalId, new BigDecimal("300.00"),
                LocalDate.of(2026, 2, 10), LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28));
        jdbcTemplate.update("UPDATE plano_pagamento SET encerrado_em = ? WHERE id_plano = ?",
                LocalDate.of(2026, 2, 15), planoMensalId);

        // Plano por aula ativo para gerar cobranças vinculadas a aulas.
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-06", 0, new BigDecimal("50.00"));

        MvcResult aulaPendenteRes = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID aulaPendenteId = UUID.fromString(json(aulaPendenteRes).get("aulas").get(0).get("id").asText());

        MvcResult aulaPagaRes = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 21), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 21), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID aulaPagaId = UUID.fromString(json(aulaPagaRes).get("aulas").get(0).get("id").asText());
        UUID cobrancaAulaPagaId = cobrancaDaAula(aulaPagaId).orElseThrow().id();
        baixarCobranca(conta, cobrancaAulaPagaId, LocalDate.of(2026, 3, 10));

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        assertThat(statusAulaNoBanco(aulaPendenteId)).isEqualTo("cancelada");
        assertThat(statusAulaNoBanco(aulaPagaId)).isEqualTo("cancelada");
        assertThat(cobrancaDaAula(aulaPendenteId).orElseThrow().status()).isEqualTo("cancelado");
        assertThat(cobrancaDaAula(aulaPagaId).orElseThrow().status()).isEqualTo("pago");
        String statusMensal = jdbcTemplate.queryForObject(
                "SELECT status FROM pagamento WHERE id_pagamento = ?", String.class, cobrancaMensalId);
        assertThat(statusMensal).isEqualTo("pendente");
    }

    @Test
    void inativacaoFazRollbackIntegralQuandoFalhaAposAlteracoesParciais() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Bateria");
        JsonNode aluno = criarAluno(conta, "Aluno Rollback");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID aulaId = UUID.fromString(json(criacao).get("aulas").get(0).get("id").asText());
        UUID cobrancaId = cobrancaDaAula(aulaId).orElseThrow().id();

        doThrow(new RuntimeException("falha simulada na inativação"))
                .when(alunoServiceSpy).inativar(any());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().is5xxServerError());

        assertThat(jdbcTemplate.queryForObject("SELECT ativo FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isTrue();
        assertThat(statusAulaNoBanco(aulaId)).isEqualTo("agendada");
        assertThat(cobrancaDaAula(aulaId).orElseThrow().status()).isEqualTo("pendente");
        Boolean planoEncerrado = jdbcTemplate.queryForObject(
                "SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE aluno_id = ? AND professor_id = ? AND encerrado_em IS NULL",
                Boolean.class, alunoId, professorId);
        assertThat(planoEncerrado).isFalse();
    }

    @Test
    void bloqueiaCriacaoDeAulaEPlanoParaAlunoInativoEPermiteAposReativacao() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Violino");
        JsonNode aluno = criarAluno(conta, "Aluno Bloqueio");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        postJson("/api/v1/alunos/" + alunoId + "/planos", planoPorAula(modalidadeId, "2026-03-10", 0, new BigDecimal("30.00")), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/reativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        MvcResult novoPlano = postJson("/api/v1/alunos/" + alunoId + "/planos", planoPorAula(modalidadeId, "2026-03-10", 0, new BigDecimal("30.00")), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID novoPlanoId = UUID.fromString(json(novoPlano).get("id").asText());

        postJson("/api/v1/aulas", aulaRequest(alunoId, novoPlanoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());
    }

    @Test
    void historicoIncluiCanceladasEPreservaIsolamento() throws Exception {
        ContaTeste conta = contaComAceite();
        ContaTeste outra = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Flauta");
        JsonNode aluno = criarAluno(conta, "Aluno Historico");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("40.00"));
        postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());
        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].status").value("CANCELADA"));

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas", outra.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void previaDesatualizadaNaoImpedeRecalculoNaConfirmacao() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Guitarra");
        JsonNode aluno = criarAluno(conta, "Aluno Previa");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());

        getJson("/api/v1/alunos/" + alunoId + "/inativacao/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aulasFuturas").value(1));

        postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 21), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 21), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aulasCanceladas").value(2));
    }

    @Test
    void inativacaoEHistoricoRespeitamIsolamentoERetornam404() throws Exception {
        ContaTeste dona = contaComAceite();
        ContaTeste outra = contaComAceite();
        JsonNode aluno = criarAluno(dona, "Aluno Dono");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        getJson("/api/v1/alunos/" + alunoId + "/inativacao/previa", outra.sessao()).andExpect(status().isNotFound());
        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", outra.csrf(), outra.sessao()).andExpect(status().isNotFound());
        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas", outra.sessao()).andExpect(status().isNotFound());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", dona.csrf(), dona.sessao()).andExpect(status().isOk());
        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", dona.csrf(), dona.sessao()).andExpect(status().isConflict());
    }

    @Test
    void historicoAulasSuportaOrdenacaoPermitidaEDesempateEstavel() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        JsonNode aluno = criarAluno(conta, "Aluno Sort Historico");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult r1 = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        MvcResult r2 = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 21), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 21), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        MvcResult r3 = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 22), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 22), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();

        String id1 = json(r1).get("aulas").get(0).get("id").asText();
        String id2 = json(r2).get("aulas").get(0).get("id").asText();
        String id3 = json(r3).get("aulas").get(0).get("id").asText();

        postSemCorpo("/api/v1/aulas/" + id2 + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].id").value(id3))
                .andExpect(jsonPath("$.content[1].id").value(id2))
                .andExpect(jsonPath("$.content[2].id").value(id1));

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=inicioEm,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(id1))
                .andExpect(jsonPath("$.content[2].id").value(id3));

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=fimEm,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(id1));

        String menorIdAgendada = id1.compareTo(id3) < 0 ? id1 : id3;
        String maiorIdAgendada = id1.compareTo(id3) < 0 ? id3 : id1;

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=status,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[0].id").value(menorIdAgendada))
                .andExpect(jsonPath("$.content[1].id").value(maiorIdAgendada))
                .andExpect(jsonPath("$.content[2].id").value(id2));

        String menorId = id1.compareTo(id2) < 0 ? (id1.compareTo(id3) < 0 ? id1 : id3) : (id2.compareTo(id3) < 0 ? id2 : id3);

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=id,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(menorId));

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=invalido,asc", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("sort"));

        getJson("/api/v1/alunos/" + alunoId + "/historico-aulas?sort=inicioEm,direcao-invalida", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").isNotEmpty())
                .andExpect(jsonPath("$.title").isNotEmpty())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.requestId").isNotEmpty());
    }

    @Test
    void concorrenciaInativacaoVsCriacaoDeAulaBloqueiaCriacao() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Canto");
        JsonNode aluno = criarAluno(conta, "Aluno Conc Aula");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        CountDownLatch inativacaoNoMeio = new CountDownLatch(1);
        CountDownLatch liberarInativacao = new CountDownLatch(1);
        doAnswer(inv -> {
            inativacaoNoMeio.countDown();
            liberarInativacao.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(financeiroServiceSpy).cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), anyList());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Integer> statusInativacao = new AtomicReference<>();
            AtomicReference<Integer> statusCriacao = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusInativacao.set(postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(inativacaoNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusCriacao.set(postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                            emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                            emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarInativacao.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
            assertThat(statusInativacao.get()).isEqualTo(200);
            assertThat(statusCriacao.get()).isIn(409);
            assertThat(jdbcTemplate.queryForObject("SELECT ativo FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isFalse();
        } finally {
            liberarInativacao.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void concorrenciaInativacaoVsCriacaoDePlanoBloqueiaCriacao() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        JsonNode aluno = criarAluno(conta, "Aluno Conc Plano");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Piano");

        CountDownLatch inativacaoNoMeio = new CountDownLatch(1);
        CountDownLatch liberarInativacao = new CountDownLatch(1);
        doAnswer(inv -> {
            inativacaoNoMeio.countDown();
            liberarInativacao.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(financeiroServiceSpy).encerrarPlanoAtivoParaInativacao(any(), any(), any());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Integer> statusInativacao = new AtomicReference<>();
            AtomicReference<Integer> statusCriacaoPlano = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusInativacao.set(postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(inativacaoNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusCriacaoPlano.set(postJson("/api/v1/alunos/" + alunoId + "/planos", planoPorAula(modalidadeId, "2026-03-10", 0, new BigDecimal("30.00")), conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarInativacao.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
            assertThat(statusInativacao.get()).isEqualTo(200);
            assertThat(statusCriacaoPlano.get()).isEqualTo(409);
        } finally {
            liberarInativacao.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void concorrenciaInativacaoVsCancelamentoOuRemarcacaoRevalidaEstado() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Cello");
        JsonNode aluno = criarAluno(conta, "Aluno Conc Rem");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID aulaId = UUID.fromString(json(criacao).get("aulas").get(0).get("id").asText());

        CountDownLatch inativacaoNoMeio = new CountDownLatch(1);
        CountDownLatch liberarInativacao = new CountDownLatch(1);
        doAnswer(inv -> {
            inativacaoNoMeio.countDown();
            liberarInativacao.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(financeiroServiceSpy).cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), anyList());

        ExecutorService executor = Executors.newFixedThreadPool(3);
        try {
            AtomicReference<Integer> statusInativacao = new AtomicReference<>();
            AtomicReference<Integer> statusCancelamento = new AtomicReference<>();
            AtomicReference<Integer> statusRemarcacao = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusInativacao.set(postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(inativacaoNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusCancelamento.set(postSemCorpo("/api/v1/aulas/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Future<?> f3 = executor.submit(() -> {
                try {
                    statusRemarcacao.set(postJson("/api/v1/aulas/" + aulaId + "/remarcacao", Map.of(
                            "inicioEm", emSaoPaulo(LocalDate.of(2026, 3, 22), 10, 0),
                            "fimEm", emSaoPaulo(LocalDate.of(2026, 3, 22), 11, 0)), conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarInativacao.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
            f3.get(15, TimeUnit.SECONDS);
            assertThat(statusInativacao.get()).isEqualTo(200);
            assertThat(statusCancelamento.get()).isIn(204, 409);
            assertThat(statusRemarcacao.get()).isIn(200, 409);
            assertThat(statusAulaNoBanco(aulaId)).isEqualTo("cancelada");
        } finally {
            liberarInativacao.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void concorrenciaInativacaoVsRegistroDeStatusRevalidaEstado() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 20));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Sax");
        JsonNode aluno = criarAluno(conta, "Aluno Conc Status");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoId, planoId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        UUID aulaId = UUID.fromString(json(criacao).get("aulas").get(0).get("id").asText());

        // Avança o relógio para permitir DADA/FALTA; a aula deixa de ser "futura" para inativação.
        clock.fixar("2026-03-20T13:30:00Z");

        CountDownLatch inativacaoNoMeio = new CountDownLatch(1);
        CountDownLatch liberarInativacao = new CountDownLatch(1);
        doAnswer(inv -> {
            inativacaoNoMeio.countDown();
            liberarInativacao.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(financeiroServiceSpy).encerrarPlanoAtivoParaInativacao(any(), any(), any());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Integer> statusInativacao = new AtomicReference<>();
            AtomicReference<Integer> statusRegistro = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusInativacao.set(postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(inativacaoNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusRegistro.set(patchJson("/api/v1/aulas/" + aulaId + "/status", Map.of("status", "DADA"),
                            conta.csrf(), conta.sessao(), MERGE_PATCH).andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarInativacao.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
            assertThat(statusInativacao.get()).isEqualTo(200);
            assertThat(statusRegistro.get()).isIn(200, 409);
            // Aula já iniciada não é cancelada pela inativação (regra: cancelar aulas futuras agendadas).
            assertThat(statusAulaNoBanco(aulaId)).isIn("agendada", "dada");
        } finally {
            liberarInativacao.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void concorrenciaInativacaoVsEncerramentoDePlanoRevalidaEstado() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        JsonNode aluno = criarAluno(conta, "Aluno Conc Plano Enc");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Sax");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-03-01", 0, new BigDecimal("50.00"));

        CountDownLatch inativacaoNoMeio = new CountDownLatch(1);
        CountDownLatch liberarInativacao = new CountDownLatch(1);
        doAnswer(inv -> {
            inativacaoNoMeio.countDown();
            liberarInativacao.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(financeiroServiceSpy).cancelarCobrancasPendentesPorAulasParaInativacao(any(), any(), anyList());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Integer> statusInativacao = new AtomicReference<>();
            AtomicReference<Integer> statusEncerramento = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusInativacao.set(postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(inativacaoNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusEncerramento.set(postSemCorpo("/api/v1/planos/" + planoId + "/encerramento", conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarInativacao.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);
            assertThat(statusInativacao.get()).isEqualTo(200);
            assertThat(statusEncerramento.get()).isIn(204, 409);
            Boolean planoEncerrado = jdbcTemplate.queryForObject(
                    "SELECT encerrado_em IS NOT NULL FROM plano_pagamento WHERE id_plano = ?", Boolean.class, planoId);
            assertThat(planoEncerrado).isTrue();
            assertThat(jdbcTemplate.queryForObject("SELECT ativo FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isFalse();
        } finally {
            liberarInativacao.countDown();
            executor.shutdownNow();
        }
    }

    private Map<String, Object> planoPorAula(UUID modalidadeId, String inicioEm, int prazoDias, BigDecimal valor) {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "POR_AULA");
        plano.put("valor", valor);
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", inicioEm);
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", prazoDias);
        return plano;
    }
}
