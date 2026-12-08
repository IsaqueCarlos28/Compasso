package br.com.compasso.financeiro;

import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

/**
 * Testes de API do núcleo financeiro (SPEC financeiro, RF22–RF25, RN20–RN30):
 * criação e consulta de planos, regra de um plano ativo por aluno e impedimento
 * de edição após geração de cobrança, sempre no escopo do professor da sessão.
 */
class FinanceiroApiTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO_PLANOS = "/api/v1/alunos/{alunoId}/planos";
    private static final String[] CAMPOS_PLANO_RESPOSTA = {
            "id", "alunoId", "modalidadeId", "frequenciaCobranca", "valor", "duracaoMinutos",
            "inicioEm", "diaVencimento", "prazoVencimentoDias", "status", "encerradoEm"
    };
    private static final MediaType MERGE_PATCH = MediaType.valueOf("application/merge-patch+json");

    @Test
    void operacaoSemSessaoRetorna401EmProblemDetails() throws Exception {
        String inexistente = "/api/v1/planos/" + UUID.randomUUID();

        getJson(inexistente, null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(header().exists("X-Request-Id"));
    }

    @Test
    void operacoesExigemAceiteDosDocumentosLegais() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");

        getJson("/api/v1/planos/" + UUID.randomUUID(), conta.sessao())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("LEGAL_ACCEPTANCE_REQUIRED"));

        postJson("/api/v1/alunos/" + UUID.randomUUID() + "/planos", planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("LEGAL_ACCEPTANCE_REQUIRED"));
    }

    @Test
    void planoMensalRetorna201ComCamposDoContrato() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        MvcResult resultado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()),
                planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.frequenciaCobranca").value("MENSAL"))
                .andExpect(jsonPath("$.valor").value(closeTo(150.0, 0.001)))
                .andExpect(jsonPath("$.inicioEm").value("2026-01-10"))
                .andExpect(jsonPath("$.diaVencimento").value(10))
                .andExpect(jsonPath("$.prazoVencimentoDias").value(nullValue()))
                .andExpect(jsonPath("$.status").value("ATIVO"))
                .andExpect(jsonPath("$.encerradoEm").value(nullValue()))
                .andReturn();

        JsonNode plano = json(resultado);
        org.assertj.core.api.Assertions.assertThat(plano.get("id").asText()).isNotBlank();
        org.assertj.core.api.Assertions.assertThat(plano.get("alunoId").asText())
                .isEqualTo(aluno.get("id").asText());
        org.assertj.core.api.Assertions.assertThat(plano.get("modalidadeId").asText())
                .isEqualTo(modalidadeId.toString());
        org.assertj.core.api.Assertions.assertThat(plano.get("duracaoMinutos").asInt()).isEqualTo(60);
        org.assertj.core.api.Assertions.assertThat(campos(plano))
                .containsExactlyInAnyOrder(CAMPOS_PLANO_RESPOSTA);

        // GET /planos/{planoId} devolve exatamente a mesma estrutura do schema Plano.
        MvcResult detalhe = getJson("/api/v1/planos/" + plano.get("id").asText(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();
        org.assertj.core.api.Assertions.assertThat(campos(json(detalhe)))
                .containsExactlyInAnyOrder(CAMPOS_PLANO_RESPOSTA);
    }

    private static java.util.List<String> campos(JsonNode node) {
        java.util.List<String> nomes = new java.util.ArrayList<>();
        node.properties().forEach(entry -> nomes.add(entry.getKey()));
        return nomes;
    }

    @Test
    void alunoComPlanoAtivoNaoPodeTerSegundoPlano() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated());

        postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void planoPorAulaAceitaPrazoDeVencimento() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoPorAula(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.frequenciaCobranca").value("POR_AULA"))
                .andExpect(jsonPath("$.valor").value(closeTo(80.0, 0.001)))
                .andExpect(jsonPath("$.diaVencimento").value(nullValue()))
                .andExpect(jsonPath("$.prazoVencimentoDias").value(7))
                .andExpect(jsonPath("$.status").value("ATIVO"));
    }

    @Test
    void configuracaoIncoerenteRetorna400ENaoPersistePlano() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        Map<String, Object> plano = planoMensal(modalidadeId);
        plano.put("prazoVencimentoDias", 5);

        postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), plano, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void planoInexistenteRetorna404() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson("/api/v1/planos/" + UUID.randomUUID(), conta.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void planoDeAlunoInexistenteRetorna404NaCriacao() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");

        postJson("/api/v1/alunos/" + UUID.randomUUID() + "/planos", planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void patchDePlanoSemCobrancasAplicaCamposEBuscaValidacao() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoMensal(modalidadeId),
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode plano = json(criado);
        String caminho = "/api/v1/planos/" + plano.get("id").asText();

        patchJson(caminho, Map.of("valor", 200.00, "inicioEm", "2026-02-01", "diaVencimento", 15), conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valor").value(closeTo(200.0, 0.001)))
                .andExpect(jsonPath("$.inicioEm").value("2026-02-01"))
                .andExpect(jsonPath("$.diaVencimento").value(15))
                .andExpect(jsonPath("$.status").value("ATIVO"));

        patchJson(caminho, Map.of("frequenciaCobranca", "MENSAL", "prazoVencimentoDias", 5), conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void patchDePlanoComCobrancaRetorna409() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoMensal(modalidadeId),
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode plano = json(criado);


        jdbcTemplate.update("""
                INSERT INTO pagamento (id_pagamento, professor_id, aluno_id, plano_id, valor, vencimento_em, periodo_inicio, periodo_fim, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendente')
                """,
                UUID.randomUUID(),
                professorId,
                UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()),
                new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10),
                LocalDate.of(2026, 1, 10),
                LocalDate.of(2026, 2, 9));

        patchJson("/api/v1/planos/" + plano.get("id").asText(), Map.of("valor", 250.00), conta)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void encerramentoRetorna204EPlanoPassaAEscerrado() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), planoMensal(modalidadeId),
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        String caminho = "/api/v1/planos/" + json(criado).get("id").asText();

        postJson(caminho + "/encerramento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(caminho, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADO"))
                .andExpect(jsonPath("$.encerradoEm").isNotEmpty());
    }

    @Test
    void encerramentoDePlanoInexistenteRetorna404() throws Exception {
        ContaTeste conta = contaComAceite();

        postJson("/api/v1/planos/" + UUID.randomUUID() + "/encerramento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void encerramentoDePlanoComInicioPassadoRetorna204() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        Map<String, Object> plano = planoMensal(modalidadeId);
        plano.put("inicioEm", LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")).minusDays(10).toString());

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), plano,
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        String caminho = "/api/v1/planos/" + json(criado).get("id").asText();

        postJson(caminho + "/encerramento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(caminho, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADO"))
                .andExpect(jsonPath("$.encerradoEm").isNotEmpty());
    }

    @Test
    void encerramentoDePlanoComInicioNaDataAtualRetorna204() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        LocalDate hoje = LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo"));
        Map<String, Object> plano = planoMensal(modalidadeId);
        plano.put("inicioEm", hoje.toString());
        plano.put("diaVencimento", Math.min(hoje.getDayOfMonth(), 28));

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), plano,
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        String caminho = "/api/v1/planos/" + json(criado).get("id").asText();

        postJson(caminho + "/encerramento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(caminho, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADO"))
                .andExpect(jsonPath("$.encerradoEm").value(hoje.toString()));
    }

    @Test
    void encerramentoDePlanoComInicioFuturoRetorna204EPreservaIntegridadeTemporal() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        LocalDate inicioFuturo = LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")).plusDays(10);
        Map<String, Object> plano = planoMensal(modalidadeId);
        plano.put("inicioEm", inicioFuturo.toString());
        plano.put("diaVencimento", Math.min(inicioFuturo.getDayOfMonth(), 28));

        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), plano,
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode planoCriado = json(criado);
        String caminho = "/api/v1/planos/" + planoCriado.get("id").asText();

        postJson(caminho + "/encerramento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(caminho, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADO"))
                .andExpect(jsonPath("$.encerradoEm").value(inicioFuturo.toString()));

        UUID planoId = UUID.fromString(planoCriado.get("id").asText());
        Boolean integridade = jdbcTemplate.queryForObject(
                "SELECT encerrado_em >= inicio_em FROM plano_pagamento WHERE id_plano = ?", Boolean.class, planoId);
        org.assertj.core.api.Assertions.assertThat(integridade).isTrue();

        // RN20: encerramento imediato libera o slot de plano ativo, mesmo para plano com início futuro.
        Map<String, Object> novoPlano = planoMensal(modalidadeId);
        novoPlano.put("inicioEm", inicioFuturo.plusDays(30).toString());
        novoPlano.put("diaVencimento", Math.min(inicioFuturo.plusDays(30).getDayOfMonth(), 28));
        postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), novoPlano, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ATIVO"));

        Integer cobrancas = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pagamento WHERE plano_id = ?", Integer.class, planoId);
        org.assertj.core.api.Assertions.assertThat(cobrancas).isZero();
    }

    @Test
    void planoDeOutroProfessorRetorna404() throws Exception {
        ContaTeste dono = contaComAceite();
        UUID professorId = professorIdDaConta(dono);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        ContaTeste outro = contaComAceite();

        JsonNode aluno = criarAluno(dono, alunoAdulto("Aluno do dono"));
        String caminho = "/api/v1/alunos/" + aluno.get("id").asText() + "/planos";

        postJson(caminho, planoMensal(modalidadeId), dono.csrf(), dono.sessao())
                .andExpect(status().isCreated());

        getJson("/api/v1/planos/" + UUID.randomUUID(), outro.sessao())
                .andExpect(status().isNotFound());

        postJson(caminho, planoMensal(modalidadeId), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void listarCobrancasRetornaCobrancasComFiltros() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));
        UUID cobrancaId = inserirCobranca(professorId, UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 1, 12), "PIX");

        getJson("/api/v1/cobrancas", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(cobrancaId.toString()))
                .andExpect(jsonPath("$.content[0].status").value("PAGO"))
                .andExpect(jsonPath("$.content[0].recebidoEm").value("2026-01-12"))
                .andExpect(jsonPath("$.content[0].formaPagamento").value("PIX"));

        getJson("/api/v1/cobrancas?mes=2026-01&status=PAGO", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        getCobrancasPorAlunoNome(conta, "  Ana Souza  ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // Espaço Unicode (NBSP) externo é aparado.
        getCobrancasPorAlunoNome(conta, "\u00A0Ana Souza\u00A0")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // Somente espaços (ASCII ou Unicode) equivale a não filtrar.
        getCobrancasPorAlunoNome(conta, "   ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        getCobrancasPorAlunoNome(conta, "\u00A0")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // Espaço interno é preservado: "Ana  Souza" não encontra "Ana Souza".
        getCobrancasPorAlunoNome(conta, "Ana  Souza")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        getJson("/api/v1/cobrancas?mes=2026-03", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        getJson("/api/v1/cobrancas?mes=2026/01", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        getJson("/api/v1/cobrancas?status=QUALQUER", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    private ResultActions getCobrancasPorAlunoNome(ContaTeste conta, String alunoNome) throws Exception {
        return mockMvc.perform(get("/api/v1/cobrancas").param("alunoNome", alunoNome).session(conta.sessao()));
    }

    @Test
    void listarCobrancasSuportaOrdenacaoPermitidaERejeitaCampoInvalido() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = UUID.fromString(plano.get("id").asText());

        UUID c1 = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null);
        UUID c2 = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 2, 10), LocalDate.of(2026, 2, 10), LocalDate.of(2026, 3, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 2, 12), "PIX");
        UUID c3 = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 3, 10), LocalDate.of(2026, 3, 10), LocalDate.of(2026, 4, 9),
                CobrancaStatus.CANCELADO, null, null);

        getJson("/api/v1/cobrancas?sort=vencimentoEm,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(c1.toString()))
                .andExpect(jsonPath("$.content[1].id").value(c2.toString()))
                .andExpect(jsonPath("$.content[2].id").value(c3.toString()));

        getJson("/api/v1/cobrancas?sort=periodoInicio,desc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(c3.toString()))
                .andExpect(jsonPath("$.content[2].id").value(c1.toString()));

        getJson("/api/v1/cobrancas?sort=periodoFim,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(c1.toString()));

        getJson("/api/v1/cobrancas?sort=valor,desc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));

        getJson("/api/v1/cobrancas?sort=status,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));

        getJson("/api/v1/cobrancas?sort=id,desc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));

        getJson("/api/v1/cobrancas?sort=valor,asc&mes=2026-02&status=PAGO", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(c2.toString()));

        getJson("/api/v1/cobrancas?sort=situacao,asc", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("sort"));

        getJson("/api/v1/cobrancas?sort=vencimentoEm,direcao-invalida", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.type").isNotEmpty())
                .andExpect(jsonPath("$.title").isNotEmpty())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.requestId").isNotEmpty());
    }

    @Test
    void listarCobrancasUsaOrdenacaoPadraoIdAscEDesempateEstavel() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = UUID.fromString(plano.get("id").asText());

        UUID c1 = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null);
        UUID c2 = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 2, 10), LocalDate.of(2026, 2, 10), LocalDate.of(2026, 3, 9),
                CobrancaStatus.PENDENTE, null, null);

        String menorId = c1.toString().compareTo(c2.toString()) < 0 ? c1.toString() : c2.toString();
        String maiorId = c1.toString().compareTo(c2.toString()) < 0 ? c2.toString() : c1.toString();

        getJson("/api/v1/cobrancas", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(menorId))
                .andExpect(jsonPath("$.content[1].id").value(maiorId));

        getJson("/api/v1/cobrancas?sort=valor,asc", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(menorId))
                .andExpect(jsonPath("$.content[1].id").value(maiorId));
    }

    @Test
    void cobrancaInexistenteRetorna404() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson("/api/v1/cobrancas/" + UUID.randomUUID(), conta.sessao())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void cobrancaDeOutroProfessorRetorna404() throws Exception {
        ContaTeste dono = contaComAceite();
        UUID professorId = professorIdDaConta(dono);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        ContaTeste outro = contaComAceite();

        JsonNode aluno = criarAluno(dono, alunoAdulto("Aluno do dono"));
        JsonNode plano = criarPlano(dono, aluno, planoMensal(modalidadeId));

        UUID cobrancaId = inserirCobranca(professorIdDaConta(dono), UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null);

        getJson("/api/v1/cobrancas/" + cobrancaId, outro.sessao())
                .andExpect(status().isNotFound());

        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa", Map.of("recebidoEm", "2026-01-12"), outro.csrf(),
                outro.sessao())
                .andExpect(status().isNotFound());

        postJson("/api/v1/cobrancas/" + cobrancaId + "/cancelamento", Map.of(), outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void baixaRegistraRecebimentoIntegral() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));

        UUID cobrancaId = inserirCobranca(professorIdDaConta(conta), UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null);

        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa",
                Map.of("recebidoEm", "2026-01-12", "formaPagamento", 123), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));

        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa",
                Map.of("recebidoEm", "2026-01-12", "formaPagamento", "  PIX  "), conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAGO"))
                .andExpect(jsonPath("$.recebidoEm").value("2026-01-12"))
                .andExpect(jsonPath("$.formaPagamento").value("PIX"));

        getJson("/api/v1/cobrancas/" + cobrancaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAGO"));
    }

    @Test
    void baixaDeCobrancaJaBaixadaRetorna409() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));

        UUID cobrancaId = inserirCobranca(professorIdDaConta(conta), UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 1, 12), "PIX");

        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa", Map.of("recebidoEm", "2026-01-15"), conta.csrf(),
                conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void cancelamentoRetorna204EAtualizaSituacao() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);

        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));

        UUID cobrancaId = inserirCobranca(professorIdDaConta(conta), UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null);

        postJson("/api/v1/cobrancas/" + cobrancaId + "/cancelamento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson("/api/v1/cobrancas/" + cobrancaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"));

        postJson("/api/v1/cobrancas/" + cobrancaId + "/cancelamento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    @Test
    void cancelamentoDeCobrancaPagaRetorna409() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal(modalidadeId));

        UUID cobrancaId = inserirCobranca(professorIdDaConta(conta), UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 1, 12), "PIX");

        postJson("/api/v1/cobrancas/" + cobrancaId + "/cancelamento", Map.of(), conta.csrf(), conta.sessao())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    private JsonNode criarPlano(ContaTeste conta, JsonNode aluno, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson(CAMINHO_PLANOS.replace("{alunoId}", aluno.get("id").asText()), corpo,
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return json(resultado);
    }

    private UUID inserirCobranca(UUID professorId,
            UUID alunoId,
            UUID planoId,
            java.math.BigDecimal valor,
            LocalDate vencimentoEm,
            LocalDate periodoInicio,
            LocalDate periodoFim,
            CobrancaStatus status,
            LocalDate dataPagamento,
            String formaPagamento) {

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
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, NULL, TRUE)
                """, modalidadeId, professorId, nome);
        return modalidadeId;
    }

    private Map<String, Object> planoMensal(UUID modalidadeId) {
        Map<String, Object> plano = new java.util.LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "MENSAL");
        plano.put("valor", new BigDecimal("150.00"));
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", "2026-01-10");
        plano.put("diaVencimento", 10);
        plano.put("prazoVencimentoDias", null);
        return plano;
    }

    private Map<String, Object> planoPorAula(UUID modalidadeId) {
        Map<String, Object> plano = new java.util.LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "POR_AULA");
        plano.put("valor", new BigDecimal("80.00"));
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", "2026-01-12");
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", 7);
        return plano;
    }

    private Map<String, Object> alunoAdulto(String nome) {
        Map<String, Object> corpo = new java.util.LinkedHashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11988887777");
        corpo.put("dataNascimento", "1990-05-10");
        corpo.put("email", "ana@exemplo.test");
        corpo.put("observacoes", "Prefere aulas à tarde.");
        corpo.put("responsavelLegal", null);
        return corpo;
    }

    private JsonNode criarAluno(ContaTeste conta, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return json(resultado);
    }

    private ResultActions patchJson(String caminho, Map<String, Object> corpo, ContaTeste conta) throws Exception {
        return patchJson(caminho, objectMapper.writeValueAsString(corpo), conta);
    }

    private ResultActions patchJson(String caminho, String corpo, ContaTeste conta) throws Exception {
        return mockMvc.perform(patch(caminho)
                .contentType(MERGE_PATCH)
                .content(corpo)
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

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }
}
