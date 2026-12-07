package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

class PerfilPublicoApiTest extends AbstractApiIntegrationTest {

    @Test
    void consultaSemSessaoRetorna401() throws Exception {
        getJson("/api/v1/publico/perfil", null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void consultaComSessaoValidaRetorna200ComContrato() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        MvcResult resultado = getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.properties().stream().map(Map.Entry::getKey))
                .containsExactlyInAnyOrder(
                        "id", "slug", "titulo", "apresentacao", "whatsappNumero", "whatsappMensagem",
                        "mostrarValores", "publicado", "publicadoEm", "emailContato", "telefoneContato",
                        "instagramUrl", "modalidades");
    }

    @Test
    void consultaRetornaDadosDoPerfilEContatoDoProfessor() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID professorId = idProfessorPorEmail(conta.email());
        jdbcTemplate.update("""
                UPDATE perfil_publico
                   SET slug = ?, titulo = ?, apresentacao = ?, whatsapp_numero = ?, whatsapp_mensagem = ?,
                       mostrar_valores = ?, publicado = ?, publicado_em = ?
                 WHERE professor_id = ?
                """, "meu-slug", "Meu Titulo", "Apresentacao", "11999998888", "Ola",
                false, true, java.sql.Timestamp.from(Instant.parse("2026-11-20T10:00:00Z")), professorId);

        MvcResult resultado = getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("id").asText()).isNotBlank();
        assertThat(body.get("slug").asText()).isEqualTo("meu-slug");
        assertThat(body.get("titulo").asText()).isEqualTo("Meu Titulo");
        assertThat(body.get("apresentacao").asText()).isEqualTo("Apresentacao");
        assertThat(body.get("whatsappNumero").asText()).isEqualTo("11999998888");
        assertThat(body.get("whatsappMensagem").asText()).isEqualTo("Ola");
        assertThat(body.get("mostrarValores").asBoolean()).isFalse();
        assertThat(body.get("publicado").asBoolean()).isTrue();
        assertThat(body.get("publicadoEm").asText()).isNotBlank();
        assertThat(body.get("emailContato").asText()).isEqualTo("contato." + conta.email());
        assertThat(body.get("telefoneContato").asText()).isEqualTo("11999999999");
        assertThat(body.get("instagramUrl").isNull()).isTrue();

        UUID idPerfil = jdbcTemplate.queryForObject(
                "SELECT id_perfil FROM perfil_publico WHERE professor_id = ?", UUID.class, professorId);
        assertThat(body.get("id").asText()).isEqualTo(idPerfil.toString());
    }

    @Test
    void consultaRetornaModalidadesDoProfessorIncluindoNaoPublicadas() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        UUID idPublicada = inserirModalidadeCopia(professorId, "Violao", "PARTICULAR", "Aulas", new BigDecimal("100.00"), 60, true);
        UUID idNaoPublicada = inserirModalidadeCopia(professorId, "Canto", "GRUPO", null, null, 45, false);

        MvcResult resultado = getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidades = json(resultado).get("modalidades");
        assertThat(modalidades).hasSize(2);
        assertThat(nos(modalidades)).extracting(n -> n.get("id").asText())
                .containsExactlyInAnyOrder(idPublicada.toString(), idNaoPublicada.toString());

        JsonNode publicada = encontrarModalidade(modalidades, idPublicada);
        assertThat(publicada.get("nome").asText()).isEqualTo("Violao");
        assertThat(publicada.get("descricao").asText()).isEqualTo("Aulas");
        assertThat(publicada.get("duracaoMinutos").asInt()).isEqualTo(60);
        assertThat(publicada.get("publicada").asBoolean()).isTrue();
        assertThat(publicada.properties().stream().map(Map.Entry::getKey))
                .containsExactlyInAnyOrder("id", "nome", "descricao", "valorReferencia", "formatosPublicos",
                        "duracaoMinutos", "publicada");
        assertThat(publicada.get("valorReferencia").decimalValue()).isEqualByComparingTo("100.00");
        assertThat(nomesFormatos(publicada)).containsExactly("PARTICULAR");

        JsonNode naoPublicada = encontrarModalidade(modalidades, idNaoPublicada);
        assertThat(naoPublicada.get("publicada").asBoolean()).isFalse();
        assertThat(nomesFormatos(naoPublicada)).containsExactly("GRUPO");
    }

    @Test
    void consultaNaoRetornaModalidadesDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);

        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());

        UUID idA = inserirModalidadeCopia(professorA, "Piano", "PARTICULAR", null, null, 30, true);
        UUID idB = inserirModalidadeCopia(professorB, "Bateria", "PARTICULAR", null, null, 30, true);

        JsonNode modalidadesA = json(getJson("/api/v1/publico/perfil", contaA.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades");
        JsonNode modalidadesB = json(getJson("/api/v1/publico/perfil", contaB.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades");

        assertThat(nos(modalidadesA)).extracting(n -> n.get("id").asText())
                .contains(idA.toString()).doesNotContain(idB.toString());
        assertThat(nos(modalidadesB)).extracting(n -> n.get("id").asText())
                .contains(idB.toString()).doesNotContain(idA.toString());
    }

    @Test
    void consultaRetornaValoresPersistidosQuandoMostrarValoresDesligado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = FALSE WHERE professor_id = ?", professorId);
        inserirModalidadeCopia(professorId, "Violao", "PARTICULAR", "Desc", new BigDecimal("150.00"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn());
        assertThat(body.get("mostrarValores").asBoolean()).isFalse();

        // V8 admin: valorReferencia ? persistido na c?pia; visibilidade p?blica ? controlada na consulta p?blica.
        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(modalidade.get("valorReferencia").decimalValue()).isEqualByComparingTo(new BigDecimal("150.00"));
    }

    @Test
    void consultaExibeValoresQuandoMostrarValoresLigado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = TRUE WHERE professor_id = ?", professorId);
        inserirModalidadeCopia(professorId, "Violao", "PARTICULAR", "Desc", new BigDecimal("150.00"), 60, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.get("valorReferencia").decimalValue()).isEqualByComparingTo(new BigDecimal("150.00"));
    }

    @Test
    void consultaIsolaDadosEntreProfessores() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);

        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ? WHERE professor_id = ?",
                "slug-a", "Titulo A", professorA);
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ? WHERE professor_id = ?",
                "slug-b", "Titulo B", professorB);

        JsonNode bodyA = json(getJson("/api/v1/publico/perfil", contaA.sessao()).andExpect(status().isOk()).andReturn());
        JsonNode bodyB = json(getJson("/api/v1/publico/perfil", contaB.sessao()).andExpect(status().isOk()).andReturn());

        assertThat(bodyA.get("slug").asText()).isEqualTo("slug-a");
        assertThat(bodyA.get("titulo").asText()).isEqualTo("Titulo A");
        assertThat(bodyA.get("emailContato").asText()).isEqualTo("contato." + contaA.email());
        assertThat(bodyB.get("slug").asText()).isEqualTo("slug-b");
        assertThat(bodyB.get("titulo").asText()).isEqualTo("Titulo B");
        assertThat(bodyB.get("emailContato").asText()).isEqualTo("contato." + contaB.email());
        assertThat(bodyA.get("id").asText()).isNotEqualTo(bodyB.get("id").asText());
    }

    @Test
    void consultaNaoCriaNemAlteraPerfilOuModalidades() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        inserirModalidadeCopia(professorId, "Violao", "PARTICULAR", "Desc", new BigDecimal("100.00"), 60, true);

        Map<String, Object> perfilAntes = jdbcTemplate.queryForMap(
                "SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        Integer totalPerfisAntes = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico", Integer.class);
        Integer totalCopiasAntes = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico_modalidade", Integer.class);

        getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk());
        getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk());

        Map<String, Object> perfilDepois = jdbcTemplate.queryForMap(
                "SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        Integer totalPerfisDepois = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico", Integer.class);
        Integer totalCopiasDepois = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico_modalidade", Integer.class);

        assertThat(totalPerfisDepois).isEqualTo(totalPerfisAntes);
        assertThat(totalCopiasDepois).isEqualTo(totalCopiasAntes);
        assertThat(perfilDepois).isEqualTo(perfilAntes);
    }

    @Test
    void consultaNaoCriaPerfilQuandoInexistente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("DELETE FROM perfil_publico WHERE professor_id = ?", professorId);

        getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.title").isNotEmpty());

        Integer totalPerfis = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
        assertThat(totalPerfis).isZero();
    }

    @Test
    void consultaRetornaCamposDePrecoPresentesComoNullQuandoInexistente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = FALSE WHERE professor_id = ?", professorId);
        inserirModalidadeCopia(professorId, "Teoria", "GRUPO", null, null, 45, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.has("valorReferencia")).isTrue();
        assertThat(modalidade.get("valorReferencia").isNull()).isTrue();
        assertThat(nomesFormatos(modalidade)).containsExactly("GRUPO");
    }

    @Test
    void consultaRetornaModalidadeNaoPublicadaComPrecosPersistidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = FALSE WHERE professor_id = ?", professorId);
        UUID idNaoPublicada = inserirModalidadeCopia(professorId, "Canto", "PARTICULAR", "Desc",
                new BigDecimal("90.00"), 50, false);

        JsonNode modalidade = encontrarModalidade(
                json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                        .get("modalidades"),
                idNaoPublicada);

        assertThat(modalidade.get("publicada").asBoolean()).isFalse();
        assertThat(modalidade.get("valorReferencia").decimalValue()).isEqualByComparingTo(new BigDecimal("90.00"));
    }

    private UUID idProfessorPorEmail(String email) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, email);
    }

    private UUID inserirModalidadeCopia(UUID professorId, String nome, String formatoPublico, String descricao,
            BigDecimal valorReferencia, Integer duracaoMinutos, boolean publicada) {
        UUID perfilId = jdbcTemplate.queryForObject(
                "SELECT id_perfil FROM perfil_publico WHERE professor_id = ?", UUID.class, professorId);
        UUID modalidadePublicaId = UUID.randomUUID();
        jdbcTemplate.execute((java.sql.Connection con) -> {
            boolean prev = con.getAutoCommit();
            con.setAutoCommit(false);
            try {
                try (java.sql.Statement st = con.createStatement()) {
                    st.execute("SET LOCAL session_replication_role = 'replica'");
                }
                try (java.sql.PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO perfil_publico_modalidade (id_modalidade_publica, perfil_id, nome, descricao, valor_referencia, duracao_minutos, publicada) VALUES (?, ?, ?, ?, ?, ?, ?)")) {
                    ps.setObject(1, modalidadePublicaId);
                    ps.setObject(2, perfilId);
                    ps.setString(3, nome);
                    ps.setString(4, descricao);
                    if (valorReferencia == null) ps.setNull(5, java.sql.Types.NUMERIC); else ps.setBigDecimal(5, valorReferencia);
                    if (duracaoMinutos == null) ps.setNull(6, java.sql.Types.SMALLINT); else ps.setInt(6, duracaoMinutos);
                    ps.setBoolean(7, publicada);
                    ps.executeUpdate();
                }
                try (java.sql.PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO perfil_publico_modalidade_formato (modalidade_publica_id, formato_publico) VALUES (?, ?)")) {
                    ps.setObject(1, modalidadePublicaId);
                    String formatoDb = switch (String.valueOf(formatoPublico).toUpperCase()) {
                        case "INDIVIDUAL", "PARTICULAR" -> "PARTICULAR";
                        case "GRUPO" -> "GRUPO";
                        default -> formatoPublico.toUpperCase();
                    };
                    ps.setString(2, formatoDb);
                    ps.executeUpdate();
                }
                try (java.sql.Statement st = con.createStatement()) {
                    st.execute("SET LOCAL session_replication_role = 'origin'");
                }
                con.commit();
            } catch (Exception e) {
                con.rollback();
                throw e;
            } finally {
                con.setAutoCommit(prev);
            }
            return null;
        });
        return modalidadePublicaId;
    }

    private static List<String> nomesFormatos(JsonNode modalidade) {
        List<String> nomes = new ArrayList<>();
        modalidade.get("formatosPublicos").forEach(n -> nomes.add(n.asText()));
        return nomes;
    }

    private static JsonNode encontrarModalidade(JsonNode modalidades, UUID id) {
        for (JsonNode modalidade : nos(modalidades)) {
            if (id.toString().equals(modalidade.get("id").asText())) {
                return modalidade;
            }
        }
        throw new AssertionError("Modalidade n?o encontrada: " + id);
    }

    private static List<JsonNode> nos(JsonNode array) {
        List<JsonNode> lista = new ArrayList<>();
        array.forEach(lista::add);
        return lista;
    }
}
