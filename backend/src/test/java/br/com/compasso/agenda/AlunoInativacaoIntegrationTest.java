package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import br.com.compasso.financeiro.service.GeracaoCobrancaService;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

class AlunoInativacaoIntegrationTest extends AbstractAgendaIntegrationTest {

    @Autowired
    private GeracaoCobrancaService geracaoCobrancaService;

    @Test
    void inativacaoCancelaAulasFuturasECobrancasElegiveisPreservandoHistorico() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        JsonNode aluno = criarAluno(conta, "Aluno Inativacao");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("50.00"));

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode aulaFutura = json(criacao).get("aulas").get(0);
        UUID aulaFuturaId = UUID.fromString(aulaFutura.get("id").asText());

        MvcResult criacaoPassada = postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
                emSaoPaulo(LocalDate.of(2026, 3, 5), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 5), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        UUID aulaPassadaId = UUID.fromString(json(criacaoPassada).get("aulas").get(0).get("id").asText());
        UUID cobrancaPassadaId = cobrancaDaAula(aulaPassadaId).orElseThrow().id();
        baixarCobranca(conta, cobrancaPassadaId, LocalDate.of(2026, 3, 6));

        // cria outra aula futura paga para garantir preservação de cobrança paga
        MvcResult criacaoFuturaPaga = postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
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
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    void bloqueiaCriacaoDeAulaEPlanoParaAlunoInativoEPermiteAposReativacao() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Violino");
        JsonNode aluno = criarAluno(conta, "Aluno Bloqueio");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/inativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        postJson("/api/v1/alunos/" + alunoId + "/planos", planoPorAula("2026-03-10", 0, new BigDecimal("30.00")), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        postSemCorpo("/api/v1/alunos/" + alunoId + "/reativacao", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        postJson("/api/v1/alunos/" + alunoId + "/planos", planoPorAula("2026-03-10", 0, new BigDecimal("30.00")), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());

        postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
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

        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("40.00"));
        postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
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
        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("50.00"));

        postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
                emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());

        getJson("/api/v1/alunos/" + alunoId + "/inativacao/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aulasFuturas").value(1));

        postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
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

    private Map<String, Object> planoPorAula(String inicioEm, int prazoDias, BigDecimal valor) {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("periodicidade", "POR_AULA");
        plano.put("valor", valor);
        plano.put("inicioEm", inicioEm);
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", prazoDias);
        return plano;
    }
}
