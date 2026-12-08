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
}
