package br.com.compasso.security;

import static org.assertj.core.api.Assertions.assertThat;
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

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.support.AbstractApiIntegrationTest;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

/**
 * Auditoria automatizada de isolamento cross-tenant (IDOR) com dois titulares fictícios.
 * Cobre leitura, escrita, associações e exportações usando recursos reais de outro professor.
 */
class CrossTenantIdorApiIntegrationTest extends AbstractApiIntegrationTest {

    private static final MediaType MERGE_PATCH = MediaType.valueOf("application/merge-patch+json");

    @Test
    void alunoDeOutroProfessor_naoPodeSerLidoAtualizadoOuUsadoEmOperacoesSensitivas() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Dono IDOR");
        UUID alunoId = UUID.fromString(alunoDono.get("id").asText());
        String base = "/api/v1/alunos/" + alunoId;

        getJson(base, outro.sessao()).andExpect(status().isNotFound());
        patchJson(base, Map.of("nome", "Invasao"), outro).andExpect(status().isNotFound());

        getJson(base + "/inativacao/previa", outro.sessao()).andExpect(status().isNotFound());
        postSemCorpo(base + "/inativacao", outro).andExpect(status().isNotFound());
        postSemCorpo(base + "/reativacao", outro).andExpect(status().isNotFound());
        getJson(base + "/historico-aulas", outro.sessao()).andExpect(status().isNotFound());
        getJson(base + "/anonimizacao/previa", outro.sessao()).andExpect(status().isNotFound());
        postJson(base + "/anonimizacao", Map.of("senha", SENHA_PADRAO, "confirmar", true), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
        postJson(base + "/exportacao", Map.of("senha", SENHA_PADRAO), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        getJson(base, dono.sessao()).andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("Aluno Dono IDOR"));
    }

    @Test
    void planosDeOutroProfessor_naoPodemSerLidosAlteradosEncerradosOuListados() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Plano Dono");
        JsonNode planoDono = criarPlanoMensal(dono, alunoDono);
        UUID planoId = UUID.fromString(planoDono.get("id").asText());
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());

        getJson("/api/v1/planos/" + planoId, outro.sessao()).andExpect(status().isNotFound());
        patchJson("/api/v1/planos/" + planoId, Map.of("valor", 999.99), outro).andExpect(status().isNotFound());
        postJson("/api/v1/planos/" + planoId + "/encerramento", Map.of(), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        getJson("/api/v1/alunos/" + alunoDonoId + "/planos", outro.sessao()).andExpect(status().isNotFound());

        getJson("/api/v1/planos/" + planoId, dono.sessao()).andExpect(status().isOk());
    }

    @Test
    void cobrancasDeOutroProfessor_naoAparecemNaListaNemPodemSerOperadas() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Cobranca Dono");
        JsonNode planoDono = criarPlanoMensal(dono, alunoDono);
        UUID professorDonoId = professorIdDaConta(dono);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());
        UUID planoDonoId = UUID.fromString(planoDono.get("id").asText());
        UUID cobrancaDonoId = inserirCobranca(professorDonoId, alunoDonoId, planoDonoId,
                new BigDecimal("150.00"), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10),
                LocalDate.of(2026, 2, 9), CobrancaStatus.PENDENTE, null, null);

        getJson("/api/v1/cobrancas/" + cobrancaDonoId, outro.sessao()).andExpect(status().isNotFound());
        postJson("/api/v1/cobrancas/" + cobrancaDonoId + "/baixa", Map.of("recebidoEm", "2026-01-12"),
                outro.csrf(), outro.sessao()).andExpect(status().isNotFound());
        postJson("/api/v1/cobrancas/" + cobrancaDonoId + "/cancelamento", Map.of(), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        MvcResult listaOutro = getJson("/api/v1/cobrancas", outro.sessao()).andExpect(status().isOk()).andReturn();
        JsonNode content = json(listaOutro).get("content");
        for (JsonNode item : content) {
            assertThat(item.get("id").asText()).isNotEqualTo(cobrancaDonoId.toString());
        }

        MvcResult listaDono = getJson("/api/v1/cobrancas", dono.sessao()).andExpect(status().isOk()).andReturn();
        assertThat(json(listaDono).get("content").toString()).contains(cobrancaDonoId.toString());
    }

    @Test
    void exportacaoCobrancas_naoExpoeDadosDeOutroProfessor() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Export Cobranca");
        JsonNode planoDono = criarPlanoMensal(dono, alunoDono);
        UUID professorDonoId = professorIdDaConta(dono);
        inserirCobranca(professorDonoId, UUID.fromString(alunoDono.get("id").asText()),
                UUID.fromString(planoDono.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 2, 10), LocalDate.of(2026, 2, 10), LocalDate.of(2026, 3, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 2, 15), "PIX");

        MvcResult resultado = postJson("/api/v1/cobrancas/exportacao",
                Map.of("mes", "2026-02", "senha", SENHA_PADRAO), outro.csrf(), outro.sessao())
                .andExpect(status().isOk()).andReturn();
        String csv = resultado.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).doesNotContain("Aluno Export Cobranca");
        assertThat(csv).doesNotContain(professorDonoId.toString());
    }

    @Test
    void aulasDeOutroProfessor_naoPodemSerLidasAlteradasOuListadas() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Aula Dono");
        UUID professorDonoId = professorIdDaConta(dono);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());
        UUID modalidadeDonoId = criarModalidade(professorDonoId, "Piano IDOR");
        JsonNode planoDono = criarPlanoMensal(dono, alunoDono, modalidadeDonoId);
        UUID planoDonoId = UUID.fromString(planoDono.get("id").asText());

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoDonoId, planoDonoId,
                "2026-12-10T10:00:00-03:00", "2026-12-10T11:00:00-03:00"), dono.csrf(), dono.sessao())
                .andExpect(status().isCreated()).andReturn();
        String aulaId = json(criacao).get("aulas").get(0).get("id").asText();

        getJson("/api/v1/aulas/" + aulaId, outro.sessao()).andExpect(status().isNotFound());
        patchJson("/api/v1/aulas/" + aulaId, Map.of("observacoes", "x"), outro).andExpect(status().isNotFound());
        postJson("/api/v1/aulas/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-12-11T10:00:00-03:00", "fimEm", "2026-12-11T11:00:00-03:00"),
                outro.csrf(), outro.sessao()).andExpect(status().isNotFound());
        getJson("/api/v1/aulas/" + aulaId + "/cancelamento/previa", outro.sessao()).andExpect(status().isNotFound());
        postSemCorpo("/api/v1/aulas/" + aulaId + "/cancelamento", outro).andExpect(status().isNotFound());
        patchJson("/api/v1/aulas/" + aulaId + "/status", Map.of("status", "DADA"), outro).andExpect(status().isNotFound());

        MvcResult lista = getJson("/api/v1/aulas?inicio=2026-12-01T00:00:00-03:00&fim=2026-12-31T23:59:59-03:00", outro.sessao())
                .andExpect(status().isOk()).andReturn();
        String content = json(lista).get("content").toString();
        assertThat(content).doesNotContain(aulaId);
        assertThat(content).doesNotContain("Aluno Aula Dono");
    }

    @Test
    void associacoesComIdsDeOutroProfessor_saoRejeitadas() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Dono Assoc");
        JsonNode alunoOutro = criarAluno(outro, "Aluno Outro Assoc");
        UUID professorDonoId = professorIdDaConta(dono);
        UUID professorOutroId = professorIdDaConta(outro);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());
        UUID alunoOutroId = UUID.fromString(alunoOutro.get("id").asText());
        UUID modalidadeDonoId = criarModalidade(professorDonoId, "Mod Dono");
        UUID modalidadeOutroId = criarModalidade(professorOutroId, "Mod Outro");
        JsonNode planoDono = criarPlanoMensal(dono, alunoDono, modalidadeDonoId);
        JsonNode planoOutro = criarPlanoMensal(outro, alunoOutro, modalidadeOutroId);
        UUID planoDonoId = UUID.fromString(planoDono.get("id").asText());
        UUID planoOutroId = UUID.fromString(planoOutro.get("id").asText());

        // n?o pode criar aula usando plano de outro professor
        postJson("/api/v1/aulas", aulaRequest(alunoDonoId, planoOutroId,
                "2026-12-12T10:00:00-03:00", "2026-12-12T11:00:00-03:00"), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
        postJson("/api/v1/aulas", aulaRequest(alunoOutroId, planoDonoId,
                "2026-12-12T10:00:00-03:00", "2026-12-12T11:00:00-03:00"), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
        postJson("/api/v1/aulas/previa", aulaRequest(alunoDonoId, planoOutroId,
                "2026-12-12T10:00:00-03:00", "2026-12-12T11:00:00-03:00"), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        MvcResult criacao = postJson("/api/v1/aulas", aulaRequest(alunoOutroId, planoOutroId,
                "2026-12-13T10:00:00-03:00", "2026-12-13T11:00:00-03:00"), outro.csrf(), outro.sessao())
                .andExpect(status().isCreated()).andReturn();
        String aulaOutroId = json(criacao).get("aulas").get(0).get("id").asText();
        // V8: troca de plano na edi??o ? bloqueada; usar plano de outro professor tamb?m n?o deve vazar.
        patchJson("/api/v1/aulas/" + aulaOutroId, Map.of("planoId", planoDonoId.toString()), outro)
                .andExpect(status().is4xxClientError());

        postJson("/api/v1/alunos/" + alunoDonoId + "/planos", planoMensalBody(modalidadeOutroId), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void exportacaoConta_naoExpoeDadosDeOutroProfessor() throws Exception {
        ContaTeste dono = contaComAceite();
        ContaTeste outro = contaComAceite();

        JsonNode alunoDono = criarAluno(dono, "Aluno Export Conta Dono");
        String emailDono = dono.email();

        MvcResult resultado = postJson("/api/v1/account/exportacao", Map.of("senha", SENHA_PADRAO),
                outro.csrf(), outro.sessao()).andExpect(status().isOk()).andReturn();
        String csv = resultado.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).doesNotContain("Aluno Export Conta Dono");
        assertThat(csv).doesNotContain(emailDono);
        assertThat(csv).doesNotContain(alunoDono.get("id").asText());
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }

    private JsonNode criarAluno(ContaTeste conta, String nome) throws Exception {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11988887777");
        corpo.put("dataNascimento", "1990-05-10");
        corpo.put("email", nome.toLowerCase().replace(" ", ".") + "@exemplo.test");
        corpo.put("observacoes", null);
        corpo.put("responsavelLegal", null);
        MvcResult resultado = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        return json(resultado);
    }

    private JsonNode criarPlanoMensal(ContaTeste conta, JsonNode aluno) throws Exception {
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade " + UUID.randomUUID());
        return criarPlanoMensal(conta, aluno, modalidadeId);
    }

    private JsonNode criarPlanoMensal(ContaTeste conta, JsonNode aluno, UUID modalidadeId) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos/" + aluno.get("id").asText() + "/planos", planoMensalBody(modalidadeId),
                conta.csrf(), conta.sessao()).andExpect(status().isCreated()).andReturn();
        return json(resultado);
    }

    private Map<String, Object> planoMensalBody(UUID modalidadeId) {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "MENSAL");
        plano.put("valor", new BigDecimal("150.00"));
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", "2026-01-10");
        plano.put("diaVencimento", 10);
        plano.put("prazoVencimentoDias", null);
        return plano;
    }

    private UUID inserirCobranca(UUID professorId, UUID alunoId, UUID planoId, BigDecimal valor,
            LocalDate vencimentoEm, LocalDate periodoInicio, LocalDate periodoFim,
            CobrancaStatus status, LocalDate dataPagamento, String formaPagamento) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO pagamento
                    (id_pagamento, professor_id, aluno_id, plano_id, valor, vencimento_em,
                     periodo_inicio, periodo_fim, status, data_pagamento, forma_pagamento)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id_pagamento
                """, UUID.class,
                UUID.randomUUID(), professorId, alunoId, planoId, valor, vencimentoEm,
                periodoInicio, periodoFim, status.valorBanco(), dataPagamento, formaPagamento);
    }

    private UUID criarModalidade(UUID professorId, String nome) {
        UUID id = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, 'mensal', TRUE)
                """, id, professorId, nome);
        return id;
    }

    private Map<String, Object> aulaRequest(UUID alunoId, UUID planoId, String inicioEm, String fimEm) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("alunoId", alunoId.toString());
        body.put("planoId", planoId.toString());
        body.put("inicioEm", inicioEm);
        body.put("fimEm", fimEm);
        body.put("observacoes", null);
        body.put("repetirSemanalmente", null);
        return body;
    }

    private ResultActions patchJson(String caminho, Map<String, Object> corpo, ContaTeste conta) throws Exception {
        return mockMvc.perform(patch(caminho)
                .contentType(MERGE_PATCH)
                .content(objectMapper.writeValueAsString(corpo))
                .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .session(conta.sessao()));
    }

    private ResultActions postSemCorpo(String caminho, ContaTeste conta) throws Exception {
        return mockMvc.perform(post(caminho)
                .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .session(conta.sessao()));
    }

    private UUID professorIdDaConta(ContaTeste conta) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, conta.email());
    }
}
