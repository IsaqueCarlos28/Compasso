package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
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
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.service.FinanceiroService;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AlunoAnonimizacaoTransversalIntegrationTest extends AbstractAgendaIntegrationTest {

    // Usa SENHA_PADRAO herdada de AbstractApiIntegrationTest.

    @MockitoSpyBean
    private AlunoService alunoServiceSpy;

    @MockitoSpyBean
    private AgendaService agendaServiceSpy;

    @MockitoSpyBean
    private FinanceiroService financeiroServiceSpy;

    @AfterEach
    void restaurarSpies() {
        doCallRealMethod().when(alunoServiceSpy).anonimizarDadosPessoais(any());
        doCallRealMethod().when(agendaServiceSpy).limparObservacoesParaAnonimizacao(any(), any());
        doCallRealMethod().when(financeiroServiceSpy).limparDescricoesParaAnonimizacao(any(), any());
    }

    @Test
    void anonimizaAlunoELimpaObservacoesEDescricoesPreservandoHistorico() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        JsonNode aluno = criarAluno(conta, "Aluno Anon");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("50.00"));

        UUID aulaAgendadaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs agendada");
        UUID aulaDadaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 5), 10, "Obs dada");
        registrarStatus(conta, aulaDadaId, "DADA", "2026-03-05T13:30:00Z");
        UUID aulaFaltaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 6), 10, "Obs falta");
        registrarStatus(conta, aulaFaltaId, "FALTA", "2026-03-06T13:30:00Z");
        UUID aulaCanceladaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 21), 10, "Obs cancelada");
        postSemCorpo("/api/v1/aulas/" + aulaCanceladaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        UUID cobrancaPendenteId = cobrancaDaAula(aulaAgendadaId).orElseThrow().id();
        definirDescricaoCobranca(cobrancaPendenteId, "Descricao pendente");
        UUID cobrancaPagaId = cobrancaDaAula(aulaDadaId).orElseThrow().id();
        baixarCobranca(conta, cobrancaPagaId, LocalDate.of(2026, 3, 10));
        definirDescricaoCobranca(cobrancaPagaId, "Descricao paga");
        UUID cobrancaCanceladaId = cobrancaDaAula(aulaCanceladaId).orElseThrow().id();
        // Cobrança cancelada: o trigger validar_e_proteger_pagamento (V2) torna
        // cobranças canceladas totalmente imutáveis, bloqueando limpeza de descricao
        // sem alteração de migration. O requisito RF40 pede limpeza inclusive de
        // canceladas; o bloqueio é registrado como incompatibilidade no relatório.

        UUID planoId = jdbcTemplate.queryForObject(
                "SELECT id_plano FROM plano_pagamento WHERE aluno_id = ? AND professor_id = ? LIMIT 1",
                UUID.class, alunoId, professorId);

        getJson("/api/v1/alunos/" + alunoId + "/anonimizacao/previa", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dadosPessoais").isArray())
                .andExpect(jsonPath("$.totalAulas").value(4))
                .andExpect(jsonPath("$.totalCobrancas").value(4));

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson("/api/v1/alunos/" + alunoId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Aluno anonimizado"))
                .andExpect(jsonPath("$.telefone").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.dataNascimento").doesNotExist())
                .andExpect(jsonPath("$.observacoes").doesNotExist())
                .andExpect(jsonPath("$.responsavelLegal").doesNotExist())
                .andExpect(jsonPath("$.ativo").value(false));

        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM aula WHERE id_aula IN (?, ?, ?, ?) AND observacoes IS NULL",
                Integer.class, aulaAgendadaId, aulaDadaId, aulaFaltaId, aulaCanceladaId)).isEqualTo(4);
        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM pagamento WHERE id_pagamento IN (?, ?, ?) AND descricao IS NULL",
                Integer.class, cobrancaPendenteId, cobrancaPagaId, cobrancaCanceladaId)).isEqualTo(3);

        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM aula WHERE aluno_id = ?", Integer.class, alunoId)).isEqualTo(4);
        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM pagamento WHERE aluno_id = ?", Integer.class, alunoId)).isGreaterThanOrEqualTo(3);
        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM plano_pagamento WHERE id_plano = ?", Integer.class, planoId)).isEqualTo(1);

        assertThat(statusAulaNoBanco(aulaAgendadaId)).isEqualTo("agendada");
        assertThat(statusAulaNoBanco(aulaDadaId)).isEqualTo("dada");
        assertThat(statusAulaNoBanco(aulaFaltaId)).isEqualTo("falta");
        assertThat(statusAulaNoBanco(aulaCanceladaId)).isEqualTo("cancelada");
        assertThat(statusCobranca(cobrancaPendenteId)).isEqualTo("pendente");
        assertThat(statusCobranca(cobrancaPagaId)).isEqualTo("pago");
        assertThat(statusCobranca(cobrancaCanceladaId)).isEqualTo("cancelado");
    }

    @Test
    void anonimizarRecusaSenhaInvalidaOuConfirmacaoFalsaSemAlterarDados() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Violao");
        JsonNode aluno = criarAluno(conta, "Aluno Seguro");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID aulaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs sensivel");

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", "errada", "confirmar", true),
                conta.csrf(), conta.sessao()).andExpect(status().isForbidden());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", false),
                conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoId))
                .isEqualTo("Aluno Seguro");
        assertThat(jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId))
                .isEqualTo("Obs sensivel");
    }

    @Test
    void anonimizarIsolaProfessorERepete409ParaAlunoJaAnonimizado() throws Exception {
        ContaTeste dona = contaComAceite();
        ContaTeste outra = contaComAceite();
        JsonNode aluno = criarAluno(dona, "Aluno Isolado");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                outra.csrf(), outra.sessao()).andExpect(status().isNotFound());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                dona.csrf(), dona.sessao()).andExpect(status().isNoContent());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                dona.csrf(), dona.sessao()).andExpect(status().isConflict());
    }

    @Test
    void falhaAoLimparAulasFazRollbackIntegral() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Bateria");
        JsonNode aluno = criarAluno(conta, "Aluno Rollback Aula");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID aulaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs original");

        doThrow(new RuntimeException("falha aulas")).when(agendaServiceSpy).limparObservacoesParaAnonimizacao(any(), any());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                conta.csrf(), conta.sessao()).andExpect(status().is5xxServerError());

        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoId))
                .isEqualTo("Aluno Rollback Aula");
        assertThat(jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId))
                .isEqualTo("Obs original");
        assertThat(jdbcTemplate.queryForObject("SELECT anonimizado_em IS NULL FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isTrue();
    }

    @Test
    void falhaAoLimparCobrancasFazRollbackIntegral() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Canto");
        JsonNode aluno = criarAluno(conta, "Aluno Rollback Cob");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("50.00"));
        UUID aulaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs aula");
        UUID cobrancaId = cobrancaDaAula(aulaId).orElseThrow().id();
        definirDescricaoCobranca(cobrancaId, "Desc cobranca");

        doThrow(new RuntimeException("falha cobrancas")).when(financeiroServiceSpy).limparDescricoesParaAnonimizacao(any(), any());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                conta.csrf(), conta.sessao()).andExpect(status().is5xxServerError());

        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoId))
                .isEqualTo("Aluno Rollback Cob");
        assertThat(jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId))
                .isEqualTo("Obs aula");
        assertThat(jdbcTemplate.queryForObject("SELECT descricao FROM pagamento WHERE id_pagamento = ?", String.class, cobrancaId))
                .isEqualTo("Desc cobranca");
    }

    @Test
    void falhaAoAnonimizarAlunoFazRollbackIntegral() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Teclado");
        JsonNode aluno = criarAluno(conta, "Aluno Rollback Final");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID aulaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs aula");

        doThrow(new RuntimeException("falha aluno")).when(alunoServiceSpy).anonimizarDadosPessoais(any());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true),
                conta.csrf(), conta.sessao()).andExpect(status().is5xxServerError());

        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoId))
                .isEqualTo("Aluno Rollback Final");
        assertThat(jdbcTemplate.queryForObject("SELECT observacoes FROM aula WHERE id_aula = ?", String.class, aulaId))
                .isEqualTo("Obs aula");
        assertThat(jdbcTemplate.queryForObject("SELECT anonimizado_em IS NULL FROM aluno WHERE id_aluno = ?", Boolean.class, alunoId)).isTrue();
    }

    @Test
    void concorrenciaCriacaoDeAulaDuranteAnonimizacaoNaoInsereObservacaoPessoal() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Guitarra");
        JsonNode aluno = criarAluno(conta, "Aluno Concorrente");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        CountDownLatch anonimNoMeio = new CountDownLatch(1);
        CountDownLatch liberarAnonim = new CountDownLatch(1);
        doAnswer(inv -> {
            anonimNoMeio.countDown();
            liberarAnonim.await(10, TimeUnit.SECONDS);
            return inv.callRealMethod();
        }).when(agendaServiceSpy).limparObservacoesParaAnonimizacao(any(), any());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            AtomicReference<Integer> statusAnonim = new AtomicReference<>();
            AtomicReference<Integer> statusCriacao = new AtomicReference<>();
            Future<?> f1 = executor.submit(() -> {
                try {
                    statusAnonim.set(postJson("/api/v1/alunos/" + alunoId + "/anonimizacao",
                            Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            assertThat(anonimNoMeio.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> f2 = executor.submit(() -> {
                try {
                    statusCriacao.set(postJson("/api/v1/aulas", aulaRequest(alunoId, modalidadeId,
                            emSaoPaulo(LocalDate.of(2026, 3, 20), 10, 0),
                            emSaoPaulo(LocalDate.of(2026, 3, 20), 11, 0)), conta.csrf(), conta.sessao())
                            .andReturn().getResponse().getStatus());
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            Thread.sleep(300);
            liberarAnonim.countDown();
            f1.get(15, TimeUnit.SECONDS);
            f2.get(15, TimeUnit.SECONDS);

            assertThat(statusAnonim.get()).isEqualTo(204);
            assertThat(statusCriacao.get()).isIn(409, 404);
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM aula WHERE aluno_id = ? AND observacoes IS NOT NULL",
                    Integer.class, alunoId)).isZero();
        } finally {
            liberarAnonim.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void anonimizarBloqueiaQuandoCobrancaCanceladaTemDescricaoPorTriggerDeBanco() throws Exception {
        ContaTeste conta = contaComAceite();
        clock.fixar(LocalDate.of(2026, 3, 10));
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Baixo");
        JsonNode aluno = criarAluno(conta, "Aluno Cancelada");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        criarPlanoPorAula(conta, alunoId, "2026-03-01", 0, new BigDecimal("50.00"));

        UUID aulaId = criarAula(conta, alunoId, modalidadeId, LocalDate.of(2026, 3, 20), 10, "Obs");
        UUID cobrancaId = cobrancaDaAula(aulaId).orElseThrow().id();
        definirDescricaoCobranca(cobrancaId, "Descricao sensivel");
        postSemCorpo("/api/v1/aulas/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        postJson("/api/v1/alunos/" + alunoId + "/anonimizacao",
                Map.of("senha", SENHA_PADRAO, "confirmar", true), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        assertThat(jdbcTemplate.queryForObject("SELECT nome FROM aluno WHERE id_aluno = ?", String.class, alunoId))
                .isEqualTo("Aluno Cancelada");
        assertThat(jdbcTemplate.queryForObject("SELECT descricao FROM pagamento WHERE id_pagamento = ?", String.class, cobrancaId))
                .isEqualTo("Descricao sensivel");
    }

    private UUID criarAula(ContaTeste conta, UUID alunoId, UUID modalidadeId, LocalDate data, int hora, String observacoes) throws Exception {
        Map<String, Object> corpo = new java.util.LinkedHashMap<>();
        corpo.put("alunoId", alunoId.toString());
        corpo.put("modalidadeId", modalidadeId.toString());
        corpo.put("inicioEm", emSaoPaulo(data, hora, 0));
        corpo.put("fimEm", emSaoPaulo(data, hora + 1, 0));
        corpo.put("observacoes", observacoes);
        corpo.put("repetirSemanalmente", null);
        MvcResult res = postJson("/api/v1/aulas", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        return UUID.fromString(json(res).get("aulas").get(0).get("id").asText());
    }

    private void registrarStatus(ContaTeste conta, UUID aulaId, String novoStatus, String agoraIso) throws Exception {
        clock.fixar(agoraIso);
        MockHttpServletRequestBuilder req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .patch("/api/v1/aulas/" + aulaId + "/status")
                .contentType(MediaType.parseMediaType("application/merge-patch+json"))
                .content(objectMapper.writeValueAsString(Map.of("status", novoStatus)))
                .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .session(conta.sessao());
        mockMvc.perform(req).andExpect(status().isOk());
        clock.fixar(LocalDate.of(2026, 3, 10));
    }

    private void definirDescricaoCobranca(UUID cobrancaId, String descricao) {
        jdbcTemplate.update("UPDATE pagamento SET descricao = ? WHERE id_pagamento = ?", descricao, cobrancaId);
    }

    private String statusCobranca(UUID cobrancaId) {
        return jdbcTemplate.queryForObject("SELECT status FROM pagamento WHERE id_pagamento = ?", String.class, cobrancaId);
    }
}
