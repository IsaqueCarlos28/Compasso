package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import tools.jackson.databind.JsonNode;

import br.com.compasso.financeiro.service.GeracaoCobrancaService;

/**
 * Comprova atomicidade entre Agenda e Financeiro: falhas financeiras durante
 * operações da Agenda devem causar rollback integral, sem estado parcial.
 */
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AgendaRollbackIntegrationTest extends AbstractAgendaIntegrationTest {

    private static final String CAMINHO_AULAS = "/api/v1/aulas";

    @MockitoSpyBean
    private GeracaoCobrancaService geracaoCobrancaService;

    @AfterEach
    void restaurarComportamentoFinanceiro() {
        doCallRealMethod().when(geracaoCobrancaService)
                .gerarCobrancaPorAula(any(), any(), any(), any(), any());
        doCallRealMethod().when(geracaoCobrancaService)
                .ajustarCobrancaPendentePorAula(any(), any(), any(), any());
        doCallRealMethod().when(geracaoCobrancaService)
                .cancelarCobrancaPendentePorAula(any(), any(), any());
    }

    @Test
    void criacaoDeSerieFazRollbackIntegralQuandoFalhaGeracaoFinanceira() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        doCallRealMethod()
                .doThrow(new RuntimeException("falha simulada na geração financeira"))
                .when(geracaoCobrancaService)
                .gerarCobrancaPorAula(any(), any(), any(), any(), any());

        postJson(CAMINHO_AULAS, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00",
                LocalDate.of(2026, 2, 24)), conta.csrf(), conta.sessao())
                .andExpect(status().is5xxServerError());

        assertThat(contarAulas(professorId))
                .as("nenhuma ocorrência parcial da série deve permanecer")
                .isZero();
        assertThat(contarCobrancas(professorId))
                .as("nenhuma cobrança parcial deve permanecer")
                .isZero();
    }

    @Test
    void remarcacaoFazRollbackIntegralQuandoFalhaAtualizacaoFinanceira() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        UUID aulaId = UUID.fromString(criacao.get("aulas").get(0).get("id").asText());
        CobrancaAula cobrancaAntes = cobrancaDaAula(aulaId).orElseThrow();

        doThrow(new RuntimeException("falha simulada no ajuste financeiro"))
                .when(geracaoCobrancaService)
                .ajustarCobrancaPendentePorAula(any(), any(), any(), any());

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-17T10:00:00-03:00",
                        "fimEm", "2026-02-17T11:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().is5xxServerError());

        // Leitura via banco para evitar ambiguidade de timezone no JSON.
        LocalDate dataInicioAula = jdbcTemplate.queryForObject("""
                SELECT (inicio_em AT TIME ZONE 'America/Sao_Paulo')::date
                  FROM aula WHERE id_aula = ?
                """, LocalDate.class, aulaId);
        assertThat(dataInicioAula).isEqualTo(LocalDate.of(2026, 2, 10));

        CobrancaAula cobrancaDepois = cobrancaDaAula(aulaId).orElseThrow();
        assertThat(cobrancaDepois.status()).isEqualTo(cobrancaAntes.status());
        assertThat(cobrancaDepois.periodoInicio()).isEqualTo(cobrancaAntes.periodoInicio());
        assertThat(cobrancaDepois.periodoFim()).isEqualTo(cobrancaAntes.periodoFim());
        assertThat(cobrancaDepois.vencimentoEm()).isEqualTo(cobrancaAntes.vencimentoEm());
    }

    @Test
    void cancelamentoFazRollbackIntegralQuandoFalhaCancelamentoFinanceiro() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        UUID aulaId = UUID.fromString(criacao.get("aulas").get(0).get("id").asText());
        CobrancaAula cobrancaAntes = cobrancaDaAula(aulaId).orElseThrow();

        doThrow(new RuntimeException("falha simulada no cancelamento financeiro"))
                .when(geracaoCobrancaService)
                .cancelarCobrancaPendentePorAula(any(), any(), any());

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().is5xxServerError());

        String statusAula = jdbcTemplate.queryForObject(
                "SELECT status FROM aula WHERE id_aula = ?", String.class, aulaId);
        assertThat(statusAula).as("aula não deve ficar cancelada parcialmente").isEqualTo("agendada");

        CobrancaAula cobrancaDepois = cobrancaDaAula(aulaId).orElseThrow();
        assertThat(cobrancaDepois.status())
                .as("cobrança não deve ficar cancelada parcialmente")
                .isEqualTo(cobrancaAntes.status());
        assertThat(cobrancaDepois.periodoInicio()).isEqualTo(cobrancaAntes.periodoInicio());
        assertThat(cobrancaDepois.periodoFim()).isEqualTo(cobrancaAntes.periodoFim());
        assertThat(cobrancaDepois.vencimentoEm()).isEqualTo(cobrancaAntes.vencimentoEm());
    }

    @Test
    void edicaoComMudancaDeDataFazRollbackIntegralQuandoFalhaAjusteFinanceiro() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        UUID aulaId = UUID.fromString(criacao.get("aulas").get(0).get("id").asText());
        CobrancaAula cobrancaAntes = cobrancaDaAula(aulaId).orElseThrow();

        doThrow(new RuntimeException("falha simulada no ajuste financeiro da edicao"))
                .when(geracaoCobrancaService)
                .ajustarCobrancaPendentePorAula(any(), any(), any(), any());

        patchMerge(CAMINHO_AULAS + "/" + aulaId, Map.of(
                "inicioEm", "2026-02-17T10:00:00-03:00",
                "fimEm", "2026-02-17T11:00:00-03:00"), conta)
                .andExpect(status().is5xxServerError());

        LocalDate dataInicioAula = jdbcTemplate.queryForObject("""
                SELECT (inicio_em AT TIME ZONE 'America/Sao_Paulo')::date
                  FROM aula WHERE id_aula = ?
                """, LocalDate.class, aulaId);
        assertThat(dataInicioAula).isEqualTo(LocalDate.of(2026, 2, 10));

        CobrancaAula cobrancaDepois = cobrancaDaAula(aulaId).orElseThrow();
        assertThat(cobrancaDepois.status()).isEqualTo(cobrancaAntes.status());
        assertThat(cobrancaDepois.periodoInicio()).isEqualTo(cobrancaAntes.periodoInicio());
        assertThat(cobrancaDepois.periodoFim()).isEqualTo(cobrancaAntes.periodoFim());
        assertThat(cobrancaDepois.vencimentoEm()).isEqualTo(cobrancaAntes.vencimentoEm());
    }
}