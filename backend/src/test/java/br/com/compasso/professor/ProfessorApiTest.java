package br.com.compasso.professor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

/**
 * Testes de API do módulo professor (SPEC professor, GET/PATCH /professor): o titular
 * é sempre resolvido pela sessão, nunca por identificador enviado pelo cliente.
 */
class ProfessorApiTest extends AbstractApiIntegrationTest {

    @Test
    void consultaSemSessaoRetorna401EmProblemDetails() throws Exception {
        MvcResult resultado = getJson("/api/v1/professor", null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(header().exists("X-Request-Id"))
                .andReturn();

        JsonNode problema = json(resultado);
        assertThat(problema.get("status").asInt()).isEqualTo(401);
        assertThat(problema.get("requestId").asText())
                .isEqualTo(resultado.getResponse().getHeader("X-Request-Id"));
    }

    @Test
    void consultaRetornaSomenteOsCamposDoContratoDoTitularAutenticado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        MvcResult resultado = getJson("/api/v1/professor", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Teste"))
                .andExpect(jsonPath("$.razaoSocial").value("Professor Teste ME"))
                .andExpect(jsonPath("$.cnpj").value(conta.cnpj()))
                .andExpect(jsonPath("$.emailContato").value("contato." + conta.email()))
                .andReturn();

        JsonNode professor = json(resultado);
        assertThat(professor.get("instagramUrl").isNull()).isTrue();
        assertThat(professor.properties().stream().map(Map.Entry::getKey))
                .containsExactlyInAnyOrder("id", "nome", "razaoSocial", "cnpj", "emailContato",
                        "telefoneContato", "instagramUrl");
        assertThat(professor.get("cnpj").asText()).hasSize(14).containsOnlyDigits();

        UUID idEsperado = jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, conta.email());
        assertThat(professor.get("id").asText()).isEqualTo(idEsperado.toString());
    }

    @Test
    void contasDiferentesNaoCompartilhamDadosEProfessorIdDoClienteEhIgnorado() throws Exception {
        ContaTeste primeira = contaAutenticada();
        ContaTeste segunda = contaAutenticada();
        aceitarDocumentosLegais(primeira);
        aceitarDocumentosLegais(segunda);

        UUID idSegunda = jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, segunda.email());

        MvcResult resultado = getJson("/api/v1/professor?professorId=" + idSegunda, primeira.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cnpj").value(primeira.cnpj()))
                .andReturn();

        JsonNode professor = json(resultado);
        assertThat(professor.get("id").asText()).isNotEqualTo(idSegunda.toString());
        assertThat(professor.get("cnpj").asText()).isEqualTo(primeira.cnpj());

        getJson("/api/v1/professor", segunda.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cnpj").value(segunda.cnpj()));
    }

    @Test
    void patchAtualizaSomenteNomeEPreservaCamposOmitidosEProtegidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        patchJson("{\"nome\":\"Novo Nome\"}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Novo Nome"))
                .andExpect(jsonPath("$.razaoSocial").value("Professor Teste ME"))
                .andExpect(jsonPath("$.cnpj").value(conta.cnpj()))
                .andExpect(jsonPath("$.emailContato").value("contato." + conta.email()))
                .andExpect(jsonPath("$.telefoneContato").value("11999999999"));

        Map<String, Object> banco = jdbcTemplate.queryForMap("""
                SELECT nome, razao_social, cnpj, email_contato, telefone_contato
                  FROM professor p JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, conta.email());
        assertThat(banco.get("nome")).isEqualTo("Novo Nome");
        assertThat(banco.get("razao_social")).isEqualTo("Professor Teste ME");
        assertThat(banco.get("cnpj")).isEqualTo(conta.cnpj());
        assertThat(banco.get("email_contato")).isEqualTo("contato." + conta.email());
        assertThat(banco.get("telefone_contato")).isEqualTo("11999999999");
    }

    @Test
    void patchAtualizaRazaoSocialSemAlterarNome() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        patchJson("{\"razaoSocial\":\"Nova Razão Social\"}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Teste"))
                .andExpect(jsonPath("$.razaoSocial").value("Nova Razão Social"));
    }

    @Test
    void patchVazioEhOperacaoSemAlteracoes() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        patchJson("{}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Teste"))
                .andExpect(jsonPath("$.razaoSocial").value("Professor Teste ME"));
    }

    @Test
    void patchRejeitaNullTextoEmBrancoPropriedadesDesconhecidasETiposInvalidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        patchJson("{\"nome\":null}", conta).andExpect(status().isBadRequest());
        patchJson("{\"nome\":\"   \"}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":null}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":\"   \"}", conta).andExpect(status().isBadRequest());
        patchJson("{\"cnpj\":\"12345678901234\"}", conta).andExpect(status().isBadRequest());
        patchJson("{\"professorId\":\"00000000-0000-0000-0000-000000000000\"}", conta)
                .andExpect(status().isBadRequest());
        patchJson("{\"nome\":123}", conta).andExpect(status().isBadRequest());
        patchJson("{\"nome\":true}", conta).andExpect(status().isBadRequest());
        patchJson("{\"nome\":[]}", conta).andExpect(status().isBadRequest());
        patchJson("{\"nome\":{}}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":123}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":true}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":[]}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":{}}", conta).andExpect(status().isBadRequest());
        patchJson("{\"nome\":\"" + "N".repeat(151) + "\"}", conta).andExpect(status().isBadRequest());
        patchJson("{\"razaoSocial\":\"" + "R".repeat(201) + "\"}", conta).andExpect(status().isBadRequest());

        getJson("/api/v1/professor", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Teste"))
                .andExpect(jsonPath("$.razaoSocial").value("Professor Teste ME"));
    }

    @Test
    void patchIsolaAlteracaoNaContaDaSessao() throws Exception {
        ContaTeste primeira = contaAutenticada();
        ContaTeste segunda = contaAutenticada();
        aceitarDocumentosLegais(primeira);
        aceitarDocumentosLegais(segunda);

        patchJson("{\"nome\":\"Titular Um\"}", primeira)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Titular Um"));

        getJson("/api/v1/professor", segunda.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Teste"));
    }

    @Test
    void patchSemSessaoRetorna401() throws Exception {
        Csrf csrf = csrf();
        mockMvc.perform(patch("/api/v1/professor")
                .contentType("application/merge-patch+json")
                .content("{\"nome\":\"Tentativa\"}")
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", csrf.token()))
                .header("X-XSRF-TOKEN", csrf.token()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void patchComMergePatchFuncionaEApplicationJsonRetorna415() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        patchJson("{\"nome\":\"Professor Atualizado\"}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Professor Atualizado"));

        MvcResult resultado = mockMvc.perform(patch("/api/v1/professor")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"Nome Ignorado\"}")
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .session(conta.sessao()))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andReturn();

        JsonNode problema = json(resultado);
        assertThat(problema.get("status").asInt()).isEqualTo(415);
        assertThat(problema.get("code").asText()).isEqualTo("UNSUPPORTED_MEDIA_TYPE");
        assertThat(problema.get("title").asText()).isEqualTo("Tipo de mídia não suportado");
        assertThat(problema.get("detail").asText()).isEqualTo("O tipo de mídia da requisição não é suportado.");
        assertThat(problema.get("requestId").asText()).isNotBlank();
        assertThat(resultado.getResponse().getContentAsString())
                .doesNotContain("HttpMediaTypeNotSupportedException")
                .doesNotContain("stackTrace")
                .doesNotContain("org.springframework");
    }

    private org.springframework.test.web.servlet.ResultActions patchJson(String corpo, ContaTeste conta)
            throws Exception {
        return mockMvc.perform(patch("/api/v1/professor")
                .contentType("application/merge-patch+json")
                .content(corpo)
                .cookie(new jakarta.servlet.http.Cookie("XSRF-TOKEN", conta.csrf().token()))
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .session(conta.sessao()));
    }
}
