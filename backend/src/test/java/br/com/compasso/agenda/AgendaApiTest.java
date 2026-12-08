package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;

/**
 * Testes de contrato e regras da Agenda: prévia sem efeitos, recorrência
 * independente, isolamento por professor, listagem, status e cancelamento.
 */
class AgendaApiTest extends AbstractAgendaIntegrationTest {

    private static final String CAMINHO_AULAS = "/api/v1/aulas";

    @Test
    void operacaoSemSessaoRetorna401EmProblemDetails() throws Exception {
        getJson(CAMINHO_AULAS + "?inicio=2026-02-01T00:00:00-03:00&fim=2026-03-01T00:00:00-03:00", null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void mutacoesExigemCsrf() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        Map<String, Object> corpo = aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");

        postJsonSemCsrf(CAMINHO_AULAS, corpo, conta.sessao())
                .andExpect(status().isForbidden());
    }

    @Test
    void previaDeSerieNaoPersisteENaoConfiaEmValoresAntigos() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        Map<String, Object> corpo = aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00",
                LocalDate.of(2026, 3, 3));

        MvcResult previa = postJson(CAMINHO_AULAS + "/previa", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAulas").value(4))
                .andExpect(jsonPath("$.totalCobrancasPrevistas").value(4))
                .andExpect(jsonPath("$.cobrancasPrevistas.length()").value(4))
                .andExpect(jsonPath("$.cobrancasPrevistas[0].valor").value(80.0))
                .andExpect(jsonPath("$.cobrancasPrevistas[0].vencimentoEm").value("2026-02-13"))
                .andExpect(jsonPath("$.cobrancasPrevistas[3].vencimentoEm").value("2026-03-06"))
                .andReturn();

        assertThat(json(previa).get("cobrancasPrevistas").size()).isEqualTo(4);
        assertThat(contarAulas(professorId)).isZero();
        assertThat(contarCobrancas(professorId)).isZero();

        MvcResult criacao = postJson(CAMINHO_AULAS, corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalCriadas").value(4))
                .andExpect(jsonPath("$.totalCobrancasPrevistas").value(4))
                .andExpect(jsonPath("$.aulas.length()").value(4))
                .andReturn();

        assertThat(json(criacao).get("aulas").size()).isEqualTo(4);
        assertThat(contarAulas(professorId)).isEqualTo(4);
        assertThat(contarCobrancas(professorId)).isEqualTo(4);
    }

    @Test
    void serieCriaOcorrenciasIndependentes() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        MvcResult resultado = postJson(CAMINHO_AULAS,
                aulaRequest(alunoId, planoId, "2026-02-10T10:00:00-03:00",
                        "2026-02-10T11:00:00-03:00", LocalDate.of(2026, 2, 24)),
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalCriadas").value(3))
                .andReturn();

        JsonNode aulas = json(resultado).get("aulas");
        List<String> ids = List.of(
                aulas.get(0).get("id").asText(),
                aulas.get(1).get("id").asText(),
                aulas.get(2).get("id").asText());
        assertThat(ids).doesNotHaveDuplicates();

        String segunda = ids.get(1);
        postSemCorpo(CAMINHO_AULAS + "/" + segunda + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(CAMINHO_AULAS + "/" + segunda, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADA"));

        getJson(CAMINHO_AULAS + "/" + ids.get(0), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGENDADA"));
        getJson(CAMINHO_AULAS + "/" + ids.get(2), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGENDADA"));
    }

    @Test
    void sobreposicaoEntreAulasDoMesmoProfessorRetorna409() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode alunoA = criarAluno(conta, "Ana Souza");
        JsonNode alunoB = criarAluno(conta, "Beto Lima");
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Grupo");
        UUID alunoAId = UUID.fromString(alunoA.get("id").asText());
        UUID alunoBId = UUID.fromString(alunoB.get("id").asText());
        UUID planoAId = criarPlanoPorAula(conta, alunoAId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));
        UUID planoBId = criarPlanoPorAula(conta, alunoBId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        Map<String, Object> aulaA = aulaRequest(alunoAId, planoAId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");
        Map<String, Object> aulaB = aulaRequest(alunoBId, planoBId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");

        criarAula(conta, aulaA);
        postJson("/api/v1/aulas", aulaB, conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        assertThat(contarAulas(professorId)).isEqualTo(1);
    }

    @Test
    void propriedadesDesconhecidasSaoRejeitadas() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        Map<String, Object> comProfessor = aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");
        comProfessor.put("professorId", UUID.randomUUID().toString());

        postJson(CAMINHO_AULAS, comProfessor, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));

        JsonNode aula = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = aula.get("aulas").get(0).get("id").asText();

        Map<String, Object> patchInvalido = new LinkedHashMap<>();
        patchInvalido.put("status", "DADA");
        patchMerge(CAMINHO_AULAS + "/" + aulaId, patchInvalido, conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));

        Map<String, Object> statusInvalido = new LinkedHashMap<>();
        statusInvalido.put("status", "DADA");
        statusInvalido.put("motivo", "teste");
        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", statusInvalido, conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));
    }

    @Test
    void listagemPorIntervaloFiltrosEPaginacao() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-17T10:00:00-03:00", "2026-02-17T11:00:00-03:00"));
        criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-03-10T10:00:00-03:00", "2026-03-10T11:00:00-03:00"));

        getJson(CAMINHO_AULAS
                + "?inicio=2026-02-01T00:00:00-03:00&fim=2026-03-01T00:00:00-03:00"
                + "&alunoId=" + alunoId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.first").value(true))
                .andExpect(jsonPath("$.last").value(true))
                .andExpect(jsonPath("$.content[0].inicioEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-10T10:00")));

        getJson(CAMINHO_AULAS
                + "?inicio=2026-02-01T00:00:00-03:00&fim=2026-04-01T00:00:00-03:00"
                + "&status=AGENDADA&sort=inicioEm,desc&page=0&size=2", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[0].inicioEm").value(
                        org.hamcrest.Matchers.startsWith("2026-03-10T10:00")));

        getJson(CAMINHO_AULAS
                + "?inicio=2026-02-01T00:00:00-03:00&fim=2026-04-01T00:00:00-03:00"
                + "&sort=nome", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        getJson(CAMINHO_AULAS + "?inicio=2026-02-01T00:00:00-03:00", conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void isolamentoEntreProfessoresRetorna404() throws Exception {
        ContaTeste dono = contaComAceite();
        JsonNode alunoDono = criarAluno(dono, "Ana Souza");
        UUID professorDonoId = professorIdDaConta(dono);
        UUID alunoDonoId = UUID.fromString(alunoDono.get("id").asText());
        UUID modalidadeDonoId = criarModalidade(professorDonoId, "Pilates");
        UUID planoDonoId = criarPlanoPorAula(dono, alunoDonoId, modalidadeDonoId, "2026-01-01", 3, new BigDecimal("80.00"));
        JsonNode criacao = criarAula(dono, aulaRequest(alunoDonoId, planoDonoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        ContaTeste outro = contaComAceite();
        JsonNode alunoOutro = criarAluno(outro, "Beto Lima");
        UUID professorOutroId = professorIdDaConta(outro);
        UUID alunoOutroId = UUID.fromString(alunoOutro.get("id").asText());
        UUID modalidadeOutroId = criarModalidade(professorOutroId, "Funcional");
        UUID planoOutroId = criarPlanoPorAula(outro, alunoOutroId, modalidadeOutroId, "2026-01-01", 3, new BigDecimal("80.00"));

        getJson(CAMINHO_AULAS + "/" + aulaId, outro.sessao())
                .andExpect(status().isNotFound());

        Map<String, Object> patch = new LinkedHashMap<>();
        patch.put("observacoes", "tentativa");
        patchMerge(CAMINHO_AULAS + "/" + aulaId, patch, outro)
                .andExpect(status().isNotFound());

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-11T10:00:00-03:00", "fimEm", "2026-02-11T11:00:00-03:00"),
                outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        getJson(CAMINHO_AULAS + "/" + aulaId + "/cancelamento/previa", outro.sessao())
                .andExpect(status().isNotFound());

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), outro)
                .andExpect(status().isNotFound());

        postJson(CAMINHO_AULAS, aulaRequest(alunoDonoId, planoOutroId,
                "2026-02-12T10:00:00-03:00", "2026-02-12T11:00:00-03:00"),
                outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        postJson(CAMINHO_AULAS, aulaRequest(alunoOutroId, planoDonoId,
                "2026-02-12T10:00:00-03:00", "2026-02-12T11:00:00-03:00"),
                outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());

        postJson(CAMINHO_AULAS + "/previa", aulaRequest(alunoDonoId, planoOutroId,
                "2026-02-12T10:00:00-03:00", "2026-02-12T11:00:00-03:00"),
                outro.csrf(), outro.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void transicoesReversiveisDeStatusRespeitamHorarioENaoAlteramCobranca() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        try {
            clock.fixar(instanteEmSaoPaulo(LocalDate.of(2026, 2, 10), 9, 0));

            JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                    "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
            String aulaId = criacao.get("aulas").get(0).get("id").asText();
            UUID aulaUuid = UUID.fromString(aulaId);
            CobrancaAula cobrancaAntes = cobrancaDaAula(aulaUuid).orElseThrow();

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), conta)
                    .andExpect(status().isConflict());
            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                    .andExpect(status().isConflict());

            clock.fixar(instanteEmSaoPaulo(LocalDate.of(2026, 2, 10), 10, 0));

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("DADA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("dada");

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("FALTA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("falta");
            assertThat(cobrancaDaAula(aulaUuid).orElseThrow().status()).isEqualTo(cobrancaAntes.status());

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("DADA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("dada");

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "AGENDADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("AGENDADA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("agendada");

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("FALTA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("falta");

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "AGENDADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("AGENDADA"));
            assertThat(statusAulaNoBanco(aulaUuid)).isEqualTo("agendada");

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "CANCELADA"), conta)
                    .andExpect(status().isBadRequest());

            CobrancaAula cobrancaDepois = cobrancaDaAula(aulaUuid).orElseThrow();
            assertThat(cobrancaDepois.status()).isEqualTo(cobrancaAntes.status());
            assertThat(cobrancaDepois.periodoInicio()).isEqualTo(cobrancaAntes.periodoInicio());
            assertThat(cobrancaDepois.periodoFim()).isEqualTo(cobrancaAntes.periodoFim());
            assertThat(cobrancaDepois.vencimentoEm()).isEqualTo(cobrancaAntes.vencimentoEm());
            assertThat(contarCobrancas(professorId)).isEqualTo(1);
        } finally {
            clock.reset();
        }
    }

    @Test
    void statusNaoAlteraCobrancaPagaENaoGeraNovaCobrancaAoDesfazer() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        try {
            clock.fixar(instanteEmSaoPaulo(LocalDate.of(2026, 2, 10), 10, 0));

            JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                    "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
            String aulaId = criacao.get("aulas").get(0).get("id").asText();
            UUID aulaUuid = UUID.fromString(aulaId);
            CobrancaAula cobranca = cobrancaDaAula(aulaUuid).orElseThrow();

            baixarCobranca(conta, cobranca.id(), LocalDate.of(2026, 2, 10));

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("FALTA"));

            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "AGENDADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("AGENDADA"));

            CobrancaAula aposStatus = cobrancaDaAula(aulaUuid).orElseThrow();
            assertThat(aposStatus.status()).isEqualTo("pago");
            assertThat(aposStatus.periodoInicio()).isEqualTo(cobranca.periodoInicio());
            assertThat(aposStatus.periodoFim()).isEqualTo(cobranca.periodoFim());
            assertThat(aposStatus.vencimentoEm()).isEqualTo(cobranca.vencimentoEm());
            assertThat(contarCobrancas(professorId)).isEqualTo(1);
        } finally {
            clock.reset();
        }
    }

    @Test
    void aulaCanceladaNaoAceitaEdicaoRemarcacaoNemStatus() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        postSemCorpo(CAMINHO_AULAS + "/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        patchMerge(CAMINHO_AULAS + "/" + aulaId, Map.of("observacoes", "tentativa"), conta)
                .andExpect(status().isConflict());

        postJson(CAMINHO_AULAS + "/" + aulaId + "/remarcacao",
                Map.of("inicioEm", "2026-02-11T10:00:00-03:00", "fimEm", "2026-02-11T11:00:00-03:00"),
                conta.csrf(), conta.sessao())
                .andExpect(status().isConflict());

        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), conta)
                .andExpect(status().isConflict());
        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "FALTA"), conta)
                .andExpect(status().isConflict());
        patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "AGENDADA"), conta)
                .andExpect(status().isConflict());

        assertThat(cobrancaDaAula(UUID.fromString(aulaId)))
                .as("cobrança POR_AULA deve ser cancelada ao cancelar a aula")
                .get()
                .extracting(CobrancaAula::status)
                .isEqualTo("cancelado");
    }

    @Test
    void edicaoMergePatchPreservaCamposAusentesELimpaObservacoes() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        patchMerge(CAMINHO_AULAS + "/" + aulaId, Map.of("observacoes", 123), conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));

        patchMerge(CAMINHO_AULAS + "/" + aulaId, Map.of("observacoes", "  Sala 2  "), conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.observacoes").value("Sala 2"))
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()));

        Map<String, Object> limpaObservacoes = new LinkedHashMap<>();
        limpaObservacoes.put("observacoes", null);
        patchMerge(CAMINHO_AULAS + "/" + aulaId, limpaObservacoes, conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.observacoes").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()));
    }

    @Test
    void modalidadeNaoPodeSerAlteradaPorPatch() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID outraModalidadeId = criarModalidade(professorId, "Violão");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        patchMerge(CAMINHO_AULAS + "/" + aulaId,
                Map.of("modalidadeId", outraModalidadeId.toString()), conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modalidadeId").value(modalidadeId.toString()));
    }

    @Test
    void respostasDeAulaIncluemPlanoEModalidadeDerivada() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        MvcResult criacao = postJson(CAMINHO_AULAS, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.aulas[0].planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.aulas[0].modalidadeId").value(modalidadeId.toString()))
                .andExpect(jsonPath("$.aulas[0].modalidadeNome").value("Pilates"))
                .andReturn();
        String aulaId = json(criacao).get("aulas").get(0).get("id").asText();

        getJson(CAMINHO_AULAS + "?inicio=2026-02-10T00:00:00-03:00&fim=2026-02-11T00:00:00-03:00",
                conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.content[0].modalidadeNome").value("Pilates"));

        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.modalidadeNome").value("Pilates"));

        patchMerge(CAMINHO_AULAS + "/" + aulaId, Map.of("observacoes", "Sala 1"), conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planoId").value(planoId.toString()))
                .andExpect(jsonPath("$.modalidadeNome").value("Pilates"));
    }

    @Test
    void nomeDaModalidadeAcompanhaCatalogoEPermaneceAposDesativacao() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Violão");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        // O nome não é snapshot: acompanha a renomeação do catálogo, como em cobranças.
        jdbcTemplate.update("UPDATE modalidade_aula SET nome = ? WHERE id_modalidade = ?",
                "Violão Clássico", modalidadeId);
        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modalidadeNome").value("Violão Clássico"));

        // Desativar a modalidade não apaga o histórico da aula nem seu nome.
        jdbcTemplate.update("UPDATE modalidade_aula SET ativa = FALSE WHERE id_modalidade = ?",
                modalidadeId);
        getJson(CAMINHO_AULAS + "/" + aulaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modalidadeNome").value("Violão Clássico"))
                .andExpect(jsonPath("$.planoId").value(planoId.toString()));
    }

    @Test
    void criacaoSemFimEmRetorna400() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        Map<String, Object> corpo = aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");
        corpo.remove("fimEm");

        postJson(CAMINHO_AULAS, corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("fimEm"));
    }

    @Test
    void reposicaoEhNovaAulaSemVinculoComACancelada() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode original = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaOriginalId = original.get("aulas").get(0).get("id").asText();

        postSemCorpo(CAMINHO_AULAS + "/" + aulaOriginalId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        JsonNode reposicao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-17T10:00:00-03:00", "2026-02-17T11:00:00-03:00"));
        String reposicaoId = reposicao.get("aulas").get(0).get("id").asText();

        assertThat(reposicaoId).isNotEqualTo(aulaOriginalId);
        getJson(CAMINHO_AULAS + "/" + reposicaoId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGENDADA"));

        Integer colunaDeVinculo = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM information_schema.columns
                 WHERE table_name = 'aula' AND column_name IN ('aula_origem_id', 'aula_original_id')
                """, Integer.class);
        assertThat(colunaDeVinculo).isZero();
    }

    @Test
    void duracaoSugeridaEEditavel() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        Map<String, Object> patch = new LinkedHashMap<>();
        patch.put("fimEm", "2026-02-10T10:45:00-03:00");
        patchMerge(CAMINHO_AULAS + "/" + aulaId, patch, conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inicioEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-10T10:00")))
                .andExpect(jsonPath("$.fimEm").value(
                        org.hamcrest.Matchers.startsWith("2026-02-10T10:45")));

        Map<String, Object> invalido = new LinkedHashMap<>();
        invalido.put("fimEm", "2026-02-10T09:00:00-03:00");
        patchMerge(CAMINHO_AULAS + "/" + aulaId, invalido, conta)
                .andExpect(status().isBadRequest());
    }

    @Test
    void serieComDataFinalAnteriorAoInicioRetorna400() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        postJson(CAMINHO_AULAS, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00",
                LocalDate.of(2026, 2, 9)), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        assertThat(contarAulas(professorId)).isZero();
    }

    @Test
    void serieAcimaDoLimiteTecnicoRetorna400SemPersistir() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));
        LocalDate inicio = LocalDate.of(2026, 2, 10);

        postJson(CAMINHO_AULAS, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00",
                inicio.plusWeeks(520)), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("repetirSemanalmente.ate"))
                .andExpect(jsonPath("$.errors[0].code").value("INVALID_VALUE"));

        assertThat(contarAulas(professorId)).isZero();
    }

    @Test
    void intervaloInvalidoNaListagemRetorna400() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson(CAMINHO_AULAS
                + "?inicio=2026-03-01T00:00:00-03:00&fim=2026-02-01T00:00:00-03:00",
                conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void cancelamentoNaoAlteraAulasVizinhasNemPlanoMensal() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoMensal(conta, alunoId, modalidadeId, "2026-01-10", 10, new BigDecimal("150.00"));

        JsonNode primeira = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        JsonNode segunda = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-17T10:00:00-03:00", "2026-02-17T11:00:00-03:00"));
        String primeiraId = primeira.get("aulas").get(0).get("id").asText();
        String segundaId = segunda.get("aulas").get(0).get("id").asText();

        postSemCorpo(CAMINHO_AULAS + "/" + primeiraId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(CAMINHO_AULAS + "/" + segundaId, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AGENDADA"));

        assertSemCobrancaDaAula(UUID.fromString(primeiraId));
        assertSemCobrancaDaAula(UUID.fromString(segundaId));

        Integer planoAtivo = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM plano_pagamento
                 WHERE id_plano = ? AND encerrado_em IS NULL
                """, Integer.class, planoId);
        assertThat(planoAtivo).isEqualTo(1);
    }

    @Test
    void statusDadaFaltaPermitidoSemEsperaReal() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Ana Souza");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Pilates");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("80.00"));

        try {
            clock.fixar(instanteEmSaoPaulo(LocalDate.of(2026, 2, 10), 10, 0));
            JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                    "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
            String aulaId = criacao.get("aulas").get(0).get("id").asText();

            clock.avancar(Duration.ofMinutes(1));
            patchMerge(CAMINHO_AULAS + "/" + aulaId + "/status", Map.of("status", "DADA"), conta)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("DADA"));
        } finally {
            clock.reset();
        }
    }
}
