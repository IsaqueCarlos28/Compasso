package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.net.URI;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import br.com.compasso.support.AbstractApiIntegrationTest;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

class ModalidadeGestaoApiTest extends AbstractApiIntegrationTest {

    private static final MediaType MERGE_PATCH = MediaType.valueOf("application/merge-patch+json");

    @Test
    void criacaoRejeitaNomeNumerico() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        postJson("/api/v1/professor/modalidades", Map.of("nome", 123), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));
    }

    @Test
    void crudModalidadeSegueContratoBasico() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        MvcResult criado = postJson("/api/v1/professor/modalidades", Map.of(
                "nome", "  Piano  ",
                "descricao", "  Aulas individuais  ",
                "valorReferencia", new BigDecimal("150.00"),
                "frequenciaCobrancaPadrao", "mensal",
                "duracaoMinutos", 60), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        JsonNode body = json(criado);
        assertThat(body.get("nome").asText()).isEqualTo("Piano");
        assertThat(body.get("ativa").asBoolean()).isTrue();
        // Entrada tolerante a minúsculas; a resposta segue o contrato (MENSAL / POR_AULA).
        assertThat(body.get("frequenciaCobrancaPadrao").asText()).isEqualTo("MENSAL");
        UUID id = UUID.fromString(body.get("id").asText());

        String location = criado.getResponse().getHeader("Location");
        assertThat(location).isNotNull();
        URI locationUri = URI.create(location);
        assertThat(locationUri.getPath()).isEqualTo("/api/v1/professor/modalidades/" + id);

        getJson("/api/v1/professor/modalidades", conta.sessao()).andExpect(status().isOk());

        // A URI do Location identifica o recurso criado e aceita operações sobre ele.
        MvcResult atualizado = mockMvc.perform(patch(locationUri.getPath())
                        .contentType(MERGE_PATCH)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "nome", "  Piano Premium  ",
                                "descricao", "  Descrição editada  ")))
                        .session(conta.sessao())
                        .header("X-XSRF-TOKEN", conta.csrf().token())
                        .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token())))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode atualizadoBody = json(atualizado);
        assertThat(atualizadoBody.get("nome").asText()).isEqualTo("Piano Premium");
        assertThat(atualizadoBody.get("descricao").asText()).isEqualTo("Descrição editada");

        mockMvc.perform(delete("/api/v1/professor/modalidades/" + id)
                        .session(conta.sessao())
                        .header("X-XSRF-TOKEN", conta.csrf().token())
                        .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token())))
                .andExpect(status().isNoContent());
    }

    @Test
    void patchValidaTiposPreservaSemanticaENaoMutaEmRequisicaoInvalida() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        MvcResult criado = postJson("/api/v1/professor/modalidades", Map.of(
                "nome", "Piano",
                "descricao", "Descrição original",
                "valorReferencia", new BigDecimal("150.00"),
                "frequenciaCobrancaPadrao", "mensal",
                "duracaoMinutos", 60), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated()).andReturn();
        String id = json(criado).get("id").asText();
        String caminho = "/api/v1/professor/modalidades/" + id;

        // Campos textuais: nenhum tipo não textual é convertido em string e nenhum container gera 500.
        for (String corpo : new String[] {
                "{\"nome\":123}",
                "{\"nome\":1.5}",
                "{\"nome\":true}",
                "{\"nome\":[]}",
                "{\"nome\":{}}",
                "{\"descricao\":[]}",
                "{\"frequenciaCobrancaPadrao\":true}" }) {
            patchModalidade(caminho, corpo, conta)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));
        }

        // additionalProperties: false documentado no OpenAPI.
        patchModalidade(caminho, "{\"desconhecida\":\"x\"}", conta)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_JSON"));

        // Regra de ativa preservada: somente booleano true é aceito.
        for (String corpo : new String[] { "{\"ativa\":false}", "{\"ativa\":\"true\"}", "{\"ativa\":null}" }) {
            patchModalidade(caminho, corpo, conta)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        }

        patchModalidade(caminho, "{\"valorReferencia\":\"100\"}", conta)
                .andExpect(status().isBadRequest());
        patchModalidade(caminho, "{\"duracaoMinutos\":1.5}", conta)
                .andExpect(status().isBadRequest());
        patchModalidade(caminho, "{\"nome\":\"   \"}", conta)
                .andExpect(status().isBadRequest());

        // Nenhuma requisição inválida alterou o recurso.
        JsonNode item = null;
        for (JsonNode candidato : json(getJson("/api/v1/professor/modalidades", conta.sessao())
                .andExpect(status().isOk()).andReturn())) {
            if (candidato.get("id").asText().equals(id)) {
                item = candidato;
                break;
            }
        }
        assertThat(item).isNotNull();
        assertThat(item.get("nome").asText()).isEqualTo("Piano");
        assertThat(item.get("descricao").asText()).isEqualTo("Descrição original");

        // null limpa a descrição; propriedades omitidas preservam o restante.
        patchModalidade(caminho, "{\"descricao\":null}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Piano"))
                .andExpect(jsonPath("$.descricao").value(org.hamcrest.Matchers.nullValue()));

        // String vazia mantém o comportamento atual: armazena vazio, não null.
        patchModalidade(caminho, "{\"descricao\":\"\"}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descricao").value(""));

        patchModalidade(caminho, "{\"nome\":\"  Piano Premium  \"}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Piano Premium"))
                .andExpect(jsonPath("$.descricao").value(""));

        patchModalidade(caminho, "{\"ativa\":true}", conta)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativa").value(true));
    }

    private ResultActions patchModalidade(String caminho, String corpo, ContaTeste conta) throws Exception {
        return mockMvc.perform(patch(caminho)
                .contentType(MERGE_PATCH)
                .content(corpo)
                .session(conta.sessao())
                .header("X-XSRF-TOKEN", conta.csrf().token())
                .cookie(new Cookie("XSRF-TOKEN", conta.csrf().token())));
    }
}
