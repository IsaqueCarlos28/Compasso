package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

class AnalyticsApiTest extends AbstractApiIntegrationTest {

    @Test
    void registrarVisitaValidaRetorna204EPersisteEvento() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-visita", true);

        Csrf csrf = csrf();
        postJson("/api/v1/publico/slug-analytics-visita/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNoContent());

        Integer total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM evento_analytics WHERE professor_id = ? AND tipo_evento = 'visualizacao'",
                Integer.class, professorId);
        assertThat(total).isEqualTo(1);
    }

    @Test
    void registrarCliqueValidoRetorna204EPersisteEvento() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-clique", true);

        Csrf csrf = csrf();
        postJson("/api/v1/publico/slug-analytics-clique/eventos", Map.of("tipo", "CLIQUE_WHATSAPP"), csrf, null)
                .andExpect(status().isNoContent());

        Integer total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM evento_analytics WHERE professor_id = ? AND tipo_evento = 'clique_whatsapp'",
                Integer.class, professorId);
        assertThat(total).isEqualTo(1);
    }

    @Test
    void registrarTipoInvalidoRetorna400() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-tipo-invalido", true);

        Csrf csrf = csrf();
        postJson("/api/v1/publico/slug-analytics-tipo-invalido/eventos", Map.of("tipo", "OUTRO"), csrf, null)
                .andExpect(status().isBadRequest());
    }

    @Test
    void registrarCorpoAusenteRetorna400() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-sem-corpo", true);

        Csrf csrf = csrf();
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(
                        "/api/v1/publico/slug-analytics-sem-corpo/eventos")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .cookie(new org.springframework.mock.web.MockCookie("XSRF-TOKEN", csrf.token()))
                .header("X-XSRF-TOKEN", csrf.token()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registrarSlugInexistenteRetorna404() throws Exception {
        Csrf csrf = csrf();
        postJson("/api/v1/publico/slug-que-nao-existe/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNotFound());
    }

    @Test
    void registrarPerfilNaoPublicadoRetorna404() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        String slug = "slug-analytics-nao-publicado";
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, publicado = FALSE, publicado_em = NULL WHERE professor_id = ?",
                slug, professorId);

        Csrf csrf = csrf();
        postJson("/api/v1/publico/" + slug + "/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNotFound());
    }

    @Test
    void registrarPostAnonimoSemCsrfRetorna403() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-sem-csrf", true);

        postJsonSemCsrf("/api/v1/publico/slug-analytics-sem-csrf/eventos", Map.of("tipo", "VISITA"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registrarPostAnonimoComCsrfInvalidoRetorna403() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-csrf-invalido", true);

        postJsonComTokensCsrf("/api/v1/publico/slug-analytics-csrf-invalido/eventos",
                Map.of("tipo", "VISITA"), "token-invalido", "outro-token-invalido", null)
                .andExpect(status().isForbidden());
    }

    @Test
    void indicadoresSemAutenticacaoRetorna401() throws Exception {
        getJson("/api/v1/publico/indicadores", null)
                .andExpect(status().isUnauthorized());
    }

    @Test
    void indicadoresAutenticadoRetornaTotaisETaxa() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-indicadores", true);

        Csrf csrf = conta.csrf();
        postJson("/api/v1/publico/slug-analytics-indicadores/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNoContent());
        postJson("/api/v1/publico/slug-analytics-indicadores/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNoContent());
        postJson("/api/v1/publico/slug-analytics-indicadores/eventos", Map.of("tipo", "CLIQUE_WHATSAPP"), csrf, null)
                .andExpect(status().isNoContent());

        MvcResult resultado = getJson("/api/v1/publico/indicadores", conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode body = json(resultado);
        assertThat(body.get("totalVisitas").asLong()).isEqualTo(2);
        assertThat(body.get("totalCliques").asLong()).isEqualTo(1);
        assertThat(body.get("taxaConversao").decimalValue()).isEqualByComparingTo("50.00");
    }

    @Test
    void indicadoresProfessorSemEventosRetornaZeros() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        MvcResult resultado = getJson("/api/v1/publico/indicadores", conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode body = json(resultado);
        assertThat(body.get("totalVisitas").asLong()).isEqualTo(0);
        assertThat(body.get("totalCliques").asLong()).isEqualTo(0);
        assertThat(body.get("taxaConversao").decimalValue()).isEqualByComparingTo("0.00");
    }

    @Test
    void indicadoresComCliquesSuperioresAVisitasTaxaAcimaDe100() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-taxa-alta", true);

        Csrf csrf = conta.csrf();
        postJson("/api/v1/publico/slug-analytics-taxa-alta/eventos", Map.of("tipo", "VISITA"), csrf, null)
                .andExpect(status().isNoContent());
        for (int i = 0; i < 3; i++) {
            postJson("/api/v1/publico/slug-analytics-taxa-alta/eventos", Map.of("tipo", "CLIQUE_WHATSAPP"), csrf, null)
                    .andExpect(status().isNoContent());
        }

        MvcResult resultado = getJson("/api/v1/publico/indicadores", conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode body = json(resultado);
        assertThat(body.get("totalVisitas").asLong()).isEqualTo(1);
        assertThat(body.get("totalCliques").asLong()).isEqualTo(3);
        assertThat(body.get("taxaConversao").decimalValue()).isEqualByComparingTo("300.00");
    }

    @Test
    void indicadoresIsoladosEntreProfessores() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);
        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());
        publicarPerfil(professorA, "slug-analytics-iso-a", true);
        publicarPerfil(professorB, "slug-analytics-iso-b", true);

        Csrf csrfA = contaA.csrf();
        postJson("/api/v1/publico/slug-analytics-iso-a/eventos", Map.of("tipo", "VISITA"), csrfA, null)
                .andExpect(status().isNoContent());

        MvcResult resultadoB = getJson("/api/v1/publico/indicadores", contaB.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode bodyB = json(resultadoB);
        assertThat(bodyB.get("totalVisitas").asLong()).isEqualTo(0);
        assertThat(bodyB.get("totalCliques").asLong()).isEqualTo(0);
    }

    @Test
    void usuarioComAceitePendentePodeConsultarPaginaPublica() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-aceite-pagina", true);

        getJson("/api/v1/publico/slug-analytics-aceite-pagina", conta.sessao())
                .andExpect(status().isOk());
    }

    @Test
    void usuarioComAceitePendentePodeRegistrarEvento() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-aceite-evento", true);

        postJson("/api/v1/publico/slug-analytics-aceite-evento/eventos", Map.of("tipo", "VISITA"), conta.csrf(), conta.sessao())
                .andExpect(status().isNoContent());
    }

    @Test
    void usuarioComAceitePendenteNaoPodeConsultarIndicadores() throws Exception {
        ContaTeste conta = contaAutenticada();
        getJson("/api/v1/publico/indicadores", conta.sessao())
                .andExpect(status().isForbidden());
    }

    @Test
    void indicadoresArredondamentoHalfUpRetorna313() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-analytics-rounding", true);
        UUID perfilId = jdbcTemplate.queryForObject(
                "SELECT id_perfil FROM perfil_publico WHERE professor_id = ?", UUID.class, professorId);

        for (int i = 0; i < 32; i++) {
            jdbcTemplate.update("""
                    INSERT INTO evento_analytics (id_evento, professor_id, perfil_id, tipo_evento, data_hora)
                    VALUES (?, ?, ?, 'visualizacao', CURRENT_TIMESTAMP)
                    """, UUID.randomUUID(), professorId, perfilId);
        }
        jdbcTemplate.update("""
                INSERT INTO evento_analytics (id_evento, professor_id, perfil_id, tipo_evento, data_hora)
                VALUES (?, ?, ?, 'clique_whatsapp', CURRENT_TIMESTAMP)
                """, UUID.randomUUID(), professorId, perfilId);

        MvcResult resultado = getJson("/api/v1/publico/indicadores", conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode body = json(resultado);
        assertThat(body.get("totalVisitas").asLong()).isEqualTo(32);
        assertThat(body.get("totalCliques").asLong()).isEqualTo(1);
        assertThat(body.get("taxaConversao").decimalValue()).isEqualByComparingTo("3.13");
    }

    @Test
    void preflightCorsParaEventoComAceitePendenteRetornaHeadersSemRegistrarEvento() throws Exception {
        ContaTeste conta = contaAutenticada();
        UUID professorId = idProfessorPorEmail(conta.email());

        Integer eventosAntes = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM evento_analytics WHERE professor_id = ?", Integer.class, professorId);

        String origem = "http://localhost:5173";
        MvcResult resultado = mockMvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options(
                        "/api/v1/publico/slug-analytics-preflight/eventos")
                        .header("Origin", origem)
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "content-type, x-xsrf-token")
                        .session(conta.sessao()))
                .andReturn();

        org.junit.jupiter.api.Assertions.assertEquals(200, resultado.getResponse().getStatus());
        assertThat(resultado.getResponse().getHeader("Access-Control-Allow-Origin")).isEqualTo(origem);
        assertThat(resultado.getResponse().getHeader("Access-Control-Allow-Credentials")).isEqualTo("true");
        String metodos = resultado.getResponse().getHeader("Access-Control-Allow-Methods");
        assertThat(metodos).contains("POST");
        String headers = resultado.getResponse().getHeader("Access-Control-Allow-Headers");
        assertThat(headers.toLowerCase()).contains("content-type");
        assertThat(headers.toLowerCase()).contains("x-xsrf-token");

        Integer eventosDepois = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM evento_analytics WHERE professor_id = ?", Integer.class, professorId);
        assertThat(eventosDepois).isEqualTo(eventosAntes);
    }

    private void publicarPerfil(UUID professorId, String slug, boolean mostrarValores) {
        jdbcTemplate.update("""
                UPDATE perfil_publico
                   SET slug = ?, mostrar_valores = ?, publicado = TRUE, publicado_em = ?
                 WHERE professor_id = ?
                """, slug, mostrarValores, Timestamp.from(Instant.parse("2026-11-20T10:00:00Z")), professorId);
    }

    private UUID idProfessorPorEmail(String email) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, email);
    }
}