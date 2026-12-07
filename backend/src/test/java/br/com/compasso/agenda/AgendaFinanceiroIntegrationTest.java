package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessException;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;

/**
 * Integração Agenda ↔ Financeiro: cobrança por aula criada, ajustada e
 * cancelada na mesma transação, com preservação de cobranças pagas e do plano
 * mensal. Todas as operações usam o contrato HTTP e o PostgreSQL real.
 */
class AgendaFinanceiroIntegrationTest extends AbstractAgendaIntegrationTest {

    private static final String CAMINHO_AULAS = "/api/v1/aulas";

    @Test
    void criacaoPorAulaGeraCobrancaRecalculadaComValorEVencimentoDoPlano() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 2, new BigDecimal("90.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        UUID aulaId = UUID.fromString(criacao.get("aulas").get(0).get("id").asText());

        CobrancaAula cobranca = cobrancaDaAula(aulaId).orElseThrow();
        assertThat(cobranca.status()).isEqualTo("pendente");
        assertThat(cobranca.valor()).isEqualByComparingTo("90.00");
        assertThat(cobranca.periodoInicio()).isEqualTo(LocalDate.of(2026, 2, 10));
        assertThat(cobranca.periodoFim()).isEqualTo(LocalDate.of(2026, 2, 10));
        assertThat(cobranca.vencimentoEm()).isEqualTo(LocalDate.of(2026, 2, 12));
    }

    @Test
    void remarcacaoPreservaIdEAtualizaSomenteCobrancaPendente() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula cobrancaAntes = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-17T14:00:00-03:00", "fimEm", "2026-02-17T15:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(aulaId))
                .andExpect(jsonPath("$.inicioEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-17T14:00")))
                .andExpect(jsonPath("$.fimEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-17T15:00")))
                .andExpect(jsonPath("$.status").value("AGENDADA"));

        CobrancaAula cobrancaDepois = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(cobrancaDepois.id()).isEqualTo(cobrancaAntes.id());
        assertThat(cobrancaDepois.status()).isEqualTo("pendente");
        assertThat(cobrancaDepois.periodoInicio()).isEqualTo(LocalDate.of(2026, 2, 17));
        assertThat(cobrancaDepois.periodoFim()).isEqualTo(LocalDate.of(2026, 2, 17));
        assertThat(cobrancaDepois.vencimentoEm()).isEqualTo(LocalDate.of(2026, 2, 20));
        assertThat(contarAulas(professorId)).isEqualTo(1);
    }

    @Test
    void remarcacaoNoMesmoDiaNaoAlteraCobrancaPendente() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula antes = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-10T16:00:00-03:00", "fimEm", "2026-02-10T17:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        CobrancaAula depois = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(depois.id()).isEqualTo(antes.id());
        assertThat(depois.periodoInicio()).isEqualTo(antes.periodoInicio());
        assertThat(depois.periodoFim()).isEqualTo(antes.periodoFim());
        assertThat(depois.vencimentoEm()).isEqualTo(antes.vencimentoEm());
    }

    @Test
    void edicaoDeDataAjustaCobrancaPendenteNaMesmaTransacao() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 1, new BigDecimal("70.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        Map<String, Object> patch = new LinkedHashMap<>();
        patch.put("inicioEm", "2026-02-12T10:00:00-03:00");
        patch.put("fimEm", "2026-02-12T11:00:00-03:00");
        patchMerge(CAMINHO_AULAS + "/" + aulaId, patch, conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(aulaId))
                .andExpect(jsonPath("$.inicioEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-12T10:00")));

        CobrancaAula cobranca = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(cobranca.status()).isEqualTo("pendente");
        assertThat(cobranca.periodoInicio()).isEqualTo(LocalDate.of(2026, 2, 12));
        assertThat(cobranca.vencimentoEm()).isEqualTo(LocalDate.of(2026, 2, 13));
    }

    @Test
    void remarcacaoNaoAlteraCobrancaPaga() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2020-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2020-02-10T10:00:00-03:00", "2020-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula pendente = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        baixarCobranca(conta, pendente.id(), LocalDate.now(ZONA));

        CobrancaAula pagaAntes = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(pagaAntes.status()).isEqualTo("pago");

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2020-02-17T10:00:00-03:00", "fimEm", "2020-02-17T11:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        CobrancaAula pagaDepois = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(pagaDepois.id()).isEqualTo(pagaAntes.id());
        assertThat(pagaDepois.status()).isEqualTo("pago");
        assertThat(pagaDepois.periodoInicio()).isEqualTo(pagaAntes.periodoInicio());
        assertThat(pagaDepois.periodoFim()).isEqualTo(pagaAntes.periodoFim());
        assertThat(pagaDepois.vencimentoEm()).isEqualTo(pagaAntes.vencimentoEm());
    }

    @Test
    void cancelamentoCancelaCobrancaPendenteEImpedeReabertura() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula pendente = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();

        getJson(CAMINHO_AULAS + "/" + aulaId + "/cancelamento/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aulaId").value(aulaId))
                .andExpect(jsonPath("$.status").value("AGENDADA"))
                .andExpect(jsonPath("$.cobranca.status").value("PENDENTE"))
                .andExpect(jsonPath("$.cobranca.valor").value(80.0))
                .andExpect(jsonPath("$.cobranca.vencimentoEm").value("2026-02-13"));

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        CobrancaAula cancelada = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(cancelada.id()).isEqualTo(pendente.id());
        assertThat(cancelada.status()).isEqualTo("cancelado");

        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADA"));

        getJson(CAMINHO_AULAS + "/" + aulaId + "/cancelamento/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cobranca").value(org.hamcrest.Matchers.nullValue()));

        assertThatThrownBy(() -> jdbcTemplate.update(
                "UPDATE aula SET status = 'agendada' WHERE id_aula = ?", UUID.fromString(aulaId)))
                .isInstanceOf(DataAccessException.class)
                .hasMessageContaining("cancelada");
    }

    @Test
    void cancelamentoPreservaCobrancaPaga() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2020-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2020-02-10T10:00:00-03:00", "2020-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula pendente = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        baixarCobranca(conta, pendente.id(), LocalDate.now(ZONA));

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        CobrancaAula paga = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(paga.status()).isEqualTo("pago");
        assertThat(paga.periodoInicio()).isEqualTo(LocalDate.of(2020, 2, 10));
        assertThat(paga.vencimentoEm()).isEqualTo(LocalDate.of(2020, 2, 13));
    }

    @Test
    void planoMensalNaoGeraCobrancaPorAulaNemMudaComRemarcacaoOuCancelamento() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoMensal(conta, alunoId, modalidadeId, "2026-01-10", 10, new BigDecimal("150.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        assertSemCobrancaDaAula(UUID.fromString(aulaId));

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-17T10:00:00-03:00", "fimEm", "2026-02-17T11:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isOk());
        assertSemCobrancaDaAula(UUID.fromString(aulaId));

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
        assertSemCobrancaDaAula(UUID.fromString(aulaId));

        Integer planoAtivo = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM plano_pagamento
                 WHERE id_plano = ? AND encerrado_em IS NULL
                """, Integer.class, planoId);
        assertThat(planoAtivo).isEqualTo(1);
    }

    @Test
    void concorrenciaEntreRemarcacaoECancelamentoMantemEstadoConsistente() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        UUID aulaId = UUID.fromString(criacao.get("aulas").get(0).get("id").asText());

        java.util.concurrent.atomic.AtomicInteger statusRemarcacao =
                new java.util.concurrent.atomic.AtomicInteger();
        java.util.concurrent.atomic.AtomicInteger statusCancelamento =
                new java.util.concurrent.atomic.AtomicInteger();

        executarConcorrenteDistinto(
                () -> {
                    postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                            Map.of("inicioEm", "2026-02-17T10:00:00-03:00",
                                    "fimEm", "2026-02-17T11:00:00-03:00"),
                            conta.csrf(), conta.sessao())
                            .andExpect(result -> statusRemarcacao.set(result.getResponse().getStatus()));
                    return null;
                },
                () -> {
                    postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento",
                            conta.csrf(), conta.sessao())
                            .andExpect(result -> statusCancelamento.set(result.getResponse().getStatus()));
                    return null;
                });

        assertThat(statusRemarcacao.get())
                .as("remarcação só pode concluir antes do cancelamento ou ser recusada após ele")
                .isIn(200, 409);
        assertThat(statusCancelamento.get())
                .as("se a remarcação vencer primeiro, o cancelamento deve prosseguir; se o cancelamento vencer, deve concluir")
                .isEqualTo(204);

        String statusAula = jdbcTemplate.queryForObject(
                "SELECT status FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(statusAula).isEqualTo("cancelada");

        CobrancaAula cobranca = cobrancaDaAula(aulaId).orElseThrow();
        assertThat(cobranca.status()).as("cobrança pendente vinculada deve ser cancelada")
                .isEqualTo("cancelado");
        assertThat(cobranca.periodoInicio())
                .as("a cobrança deve refletir a remarcação somente quando ela adquiriu os locks primeiro")
                .isEqualTo(statusRemarcacao.get() == 200
                        ? LocalDate.of(2026, 2, 17)
                        : LocalDate.of(2026, 2, 10));

        Integer cobrancasPendentes = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM pagamento
                 WHERE aula_id = ? AND status = 'pendente'
                """, Integer.class, aulaId);
        assertThat(cobrancasPendentes).isZero();
    }

    @Test
    void criacaoDeSeriePorAulaGeraUmaCobrancaPorOcorrencia() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 0, new BigDecimal("100.00"));

        MvcResult resultado = postJson(CAMINHO_AULAS,
                aulaRequest(alunoId, planoId, "2026-02-10T10:00:00-03:00",
                        "2026-02-10T11:00:00-03:00", LocalDate.of(2026, 2, 24)),
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode aulas = json(resultado).get("aulas");
        assertThat(aulas.size()).isEqualTo(3);
        assertThat(contarCobrancas(professorId)).isEqualTo(3);

        for (JsonNode aula : aulas) {
            UUID aulaId = UUID.fromString(aula.get("id").asText());
            CobrancaAula cobranca = cobrancaDaAula(aulaId).orElseThrow();
            assertThat(cobranca.status()).isEqualTo("pendente");
            assertThat(cobranca.valor()).isEqualByComparingTo("100.00");
            assertThat(cobranca.vencimentoEm()).isEqualTo(cobranca.periodoInicio());
        }
    }

    @Test
    void statusNaoAlteraCobrancaPendente() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2020-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2020-02-10T10:00:00-03:00", "2020-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula antes = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();

        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FALTA"));

        CobrancaAula depois = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();
        assertThat(depois.id()).isEqualTo(antes.id());
        assertThat(depois.status()).isEqualTo("pendente");
        assertThat(depois.periodoInicio()).isEqualTo(antes.periodoInicio());
        assertThat(depois.vencimentoEm()).isEqualTo(antes.vencimentoEm());
    }

    private void executarConcorrenteDistinto(Callable<Void>... tarefas) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(tarefas.length);
        try {
            CountDownLatch pronto = new CountDownLatch(tarefas.length);
            CountDownLatch iniciar = new CountDownLatch(1);
            List<Future<Void>> futures = new ArrayList<>();
            for (Callable<Void> tarefa : tarefas) {
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    iniciar.await(10, TimeUnit.SECONDS);
                    return tarefa.call();
                }));
            }
            assertThat(pronto.await(10, TimeUnit.SECONDS)).isTrue();
            iniciar.countDown();
            for (Future<Void> futuro : futures) {
                futuro.get(20, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }
    }
}
