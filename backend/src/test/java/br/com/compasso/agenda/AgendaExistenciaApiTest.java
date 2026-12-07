package br.com.compasso.agenda;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.JsonNode;

/**
 * Contrato da verificação de existência de aulas usada pelo onboarding.
 *
 * <p>O endpoint não recebe janela de datas: qualquer aula registrada pelo
 * professor autenticado, em semana passada, atual ou futura, deve ser
 * reconhecida. A ausência de aulas é distinta de erro HTTP, e o resultado é
 * isolado por professor.</p>
 */
class AgendaExistenciaApiTest extends AbstractAgendaIntegrationTest {

    private static final String CAMINHO_EXISTENCIA = "/api/v1/aulas/existencia";

    @Test
    void semSessaoRetorna401EmProblemDetails() throws Exception {
        getJson(CAMINHO_EXISTENCIA, null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void professorSemAulasRecebeExisteFalse() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson(CAMINHO_EXISTENCIA, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(false));
    }

    @Test
    void aulaEmSemanaAnteriorEExiste() throws Exception {
        ContaTeste conta = contaComAceite();
        criarAulaDoProfessor(conta, "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00");

        getJson(CAMINHO_EXISTENCIA, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(true));
    }

    @Test
    void aulaEmSemanaFuturaEExiste() throws Exception {
        ContaTeste conta = contaComAceite();
        criarAulaDoProfessor(conta, "2027-06-15T09:00:00-03:00", "2027-06-15T10:00:00-03:00");

        getJson(CAMINHO_EXISTENCIA, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(true));
    }

    @Test
    void aulaCanceladaContinuaIndicandoQueOProfessorJaCadastrouAulas() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aula = criarAulaDoProfessor(conta, "2026-02-11T10:00:00-03:00", "2026-02-11T11:00:00-03:00");
        UUID aulaId = UUID.fromString(aula.get("id").asText());

        postSemCorpo("/api/v1/aulas/" + aulaId + "/cancelamento", conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());

        getJson(CAMINHO_EXISTENCIA, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(true));
    }

    @Test
    void aulasDeOutroProfessorNaoAfetamOResultado() throws Exception {
        ContaTeste professorComAula = contaComAceite();
        criarAulaDoProfessor(professorComAula, "2026-02-12T10:00:00-03:00", "2026-02-12T11:00:00-03:00");

        ContaTeste outroProfessor = contaComAceite();

        getJson(CAMINHO_EXISTENCIA, outroProfessor.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(false));

        getJson(CAMINHO_EXISTENCIA, professorComAula.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(true));
    }

    @Test
    void endpointNaoExigeParametrosDeData() throws Exception {
        ContaTeste conta = contaComAceite();

        // Sem inicio/fim: diferente de GET /aulas, a verificação não depende de janela.
        getJson(CAMINHO_EXISTENCIA, conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").exists());
    }

    private JsonNode criarAulaDoProfessor(ContaTeste conta, String inicioEm, String fimEm) throws Exception {
        JsonNode aluno = criarAluno(conta, "Aluno da existência");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Violão");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3, new BigDecimal("90.00"));

        Map<String, Object> corpo = aulaRequest(alunoId, planoId, inicioEm, fimEm);
        return criarAula(conta, corpo).get("aulas").get(0);
    }
}
