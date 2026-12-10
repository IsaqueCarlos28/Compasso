package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

/**
 * Regra vigente: modalidade inativa não pode originar novas contratações nem
 * novas aulas. A desativação é lógica e preserva contratos, aulas, cobranças e
 * histórico já existentes.
 */
class ModalidadeInativaIntegrationTest extends AbstractAgendaIntegrationTest {

    private static final String CAMINHO_AULAS = "/api/v1/aulas";

    @Test
    void criacaoDeContratacaoComModalidadeAtivaDoProfessorEhPermitida() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        postJson(caminhoPlanos(alunoId), planoPorAula(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()));
    }

    @Test
    void criacaoDeContratacaoComModalidadeInativaDoProfessorEhRejeitada() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());

        desativarModalidade(conta, modalidadeId);
        long planosAntes = contarPlanos(professorId);

        postJson(caminhoPlanos(alunoId), planoPorAula(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.detail").value(containsString("inativa")));

        assertThat(contarPlanos(professorId)).isEqualTo(planosAntes);
    }

    @Test
    void criacaoDeAulaComModalidadeAtivaDoProfessorEhPermitida() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));

        assertThat(contarAulas(professorId)).isEqualTo(1);
    }

    @Test
    void criacaoDeAulaComModalidadeInativaDoProfessorEhRejeitada() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        desativarModalidade(conta, modalidadeId);
        long aulasAntes = contarAulas(professorId);
        long cobrancasAntes = contarCobrancas(professorId);

        Map<String, Object> requisicao = aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");

        postJson(CAMINHO_AULAS, requisicao, conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.detail").value(containsString("inativa")));

        postJson(CAMINHO_AULAS + "/previa", requisicao, conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));

        assertThat(contarAulas(professorId)).isEqualTo(aulasAntes);
        assertThat(contarCobrancas(professorId)).isEqualTo(cobrancasAntes);
    }

    @Test
    void criacaoDeContratacaoComModalidadeDeOutroProfessorRetorna404() throws Exception {
        ContaTeste dono = contaComAceite();
        JsonNode alunoDono = criarAluno(dono, "Ana Souza");
        UUID professorDonoId = professorIdDaConta(dono);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());

        ContaTeste outro = contaComAceite();
        criarAluno(outro, "Beto Lima");
        UUID modalidadeOutroId = criarModalidade(professorIdDaConta(outro), "Funcional");
        long planosAntes = contarPlanos(professorDonoId);

        postJson(caminhoPlanos(alunoDonoId), planoPorAula(modalidadeOutroId), dono.csrf(), dono.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        assertThat(contarPlanos(professorDonoId)).isEqualTo(planosAntes);
    }

    @Test
    void criacaoDeAulaComContratacaoDeOutroProfessorRetorna404() throws Exception {
        ContaTeste dono = contaComAceite();
        JsonNode alunoDono = criarAluno(dono, "Ana Souza");
        UUID professorDonoId = professorIdDaConta(dono);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());

        ContaTeste outro = contaComAceite();
        JsonNode alunoOutro = criarAluno(outro, "Beto Lima");
        UUID professorOutroId = professorIdDaConta(outro);
        UUID alunoOutroId = UUID.fromString(alunoOutro.get("id").asText());
        UUID modalidadeOutroId = criarModalidade(professorOutroId, "Funcional");
        UUID planoOutroId = criarPlanoPorAula(outro, alunoOutroId, modalidadeOutroId, "2026-01-01", 3,
                new BigDecimal("80.00"));

        postJson(CAMINHO_AULAS, aulaRequest(alunoDonoId, planoOutroId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"), dono.csrf(), dono.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        assertThat(contarAulas(professorDonoId)).isZero();
    }

    @Test
    void desativacaoComContratacaoExistentePreservaHistoricoEBlocaNovosUsos() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        desativarModalidade(conta, modalidadeId);

        assertThat(modalidadeAtiva(modalidadeId)).isFalse();
        getJson("/api/v1/planos/" + planoId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(planoId.toString()))
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()));
        getJson("/api/v1/alunos/" + alunoId + "/planos", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(planoId.toString()));

        postJson(caminhoPlanos(alunoId), planoPorAula(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void desativacaoComAulaExistentePreservaAulaCobrancaEConsultas() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));
        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();
        CobrancaAula cobranca = cobrancaDaAula(UUID.fromString(aulaId)).orElseThrow();

        desativarModalidade(conta, modalidadeId);

        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(aulaId))
                .andExpect(jsonPath("$.planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()))
                .andExpect(jsonPath("$.modalidadeNome").value("Pilates"));
        getJson("/api/v1/cobrancas/" + cobranca.id(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(cobranca.id().toString()));

        assertThat(contarAulas(professorId)).isEqualTo(1);
        assertThat(contarCobrancas(professorId)).isEqualTo(1);

        postJson(CAMINHO_AULAS, aulaRequest(alunoId, planoId,
                "2026-02-17T10:00:00-03:00", "2026-02-17T11:00:00-03:00"), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));

        assertThat(contarAulas(professorId)).isEqualTo(1);
    }

    private String caminhoPlanos(UUID alunoId) {
        return "/api/v1/alunos/" + alunoId + "/planos";
    }

    private Map<String, Object> planoPorAula(UUID modalidadeId) {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "POR_AULA");
        plano.put("valor", new BigDecimal("80.00"));
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", "2026-01-01");
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", 3);
        return plano;
    }

    private void desativarModalidade(ContaTeste conta, UUID modalidadeId) throws Exception {
        mockMvc.perform(delete("/api/v1/professor/modalidades/" + modalidadeId)
                        .session(conta.sessao())
                        .header("X-XSRF-TOKEN", conta.csrf().token())
                        .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token())))
                .andExpect(status().isNoContent());
    }

    private long contarPlanos(UUID professorId) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM plano_pagamento WHERE professor_id = ?", Long.class, professorId);
    }

    private boolean modalidadeAtiva(UUID modalidadeId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT ativa FROM modalidade_aula WHERE id_modalidade = ?", Boolean.class, modalidadeId));
    }
}
