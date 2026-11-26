package br.com.compasso.application.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;

class ActuatorSecurityApiTest extends AbstractApiIntegrationTest {

    @Test
    void healthEInfoSaoPublicos() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/info")).andExpect(status().isOk());
    }

    @Test
    void endpointsSensiveisNaoSaoExpostosAnonimamente() throws Exception {
        List<String> sensiveis = List.of(
                "/actuator/env",
                "/actuator/configprops",
                "/actuator/beans",
                "/actuator/mappings",
                "/actuator/metrics",
                "/actuator/loggers",
                "/actuator/threaddump",
                "/actuator/heapdump",
                "/actuator/scheduledtasks",
                "/actuator/prometheus");

        for (String caminho : sensiveis) {
            MvcResult resultado = mockMvc.perform(get(caminho)).andReturn();
            int status = resultado.getResponse().getStatus();
            String corpo = resultado.getResponse().getContentAsString();

            assertThat(status)
                    .as("endpoint sensível %s não deve ser acessível anonimamente", caminho)
                    .isIn(401, 403, 404);
            assertThat(status).as(caminho).isNotEqualTo(200);
            assertThat(corpo.toLowerCase())
                    .as(caminho)
                    .doesNotContain("password")
                    .doesNotContain("secret")
                    .doesNotContain("jdbc:")
                    .doesNotContain("spring.datasource");
        }
    }
}
