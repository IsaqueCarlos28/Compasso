package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

class PublicPageApiTest extends AbstractApiIntegrationTest {

    @Test
    void consultaPublicaPerfilPublicadoRetorna200SemAutenticacao() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-publico", true);

        getJson("/api/v1/publico/slug-publico", null)
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"));
    }

    @Test
    void consultaPublicaSlugInexistenteRetorna404() throws Exception {
        getJson("/api/v1/publico/slug-que-nao-existe", null)
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void consultaPublicaPerfilNaoPublicadoRetorna404() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        String slug = "slug-nao-publicado";
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, publicado = FALSE, publicado_em = NULL WHERE professor_id = ?",
                slug, professorId);

        getJson("/api/v1/publico/" + slug, null)
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void consultaPublicaNaoRetornaPerfilDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);

        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());
        publicarPerfil(professorA, "slug-prof-a", true);
        publicarPerfil(professorB, "slug-prof-b", true);
        jdbcTemplate.update("UPDATE perfil_publico SET titulo = ? WHERE professor_id = ?", "Titulo A", professorA);
        jdbcTemplate.update("UPDATE perfil_publico SET titulo = ? WHERE professor_id = ?", "Titulo B", professorB);

        JsonNode bodyA = json(getJson("/api/v1/publico/slug-prof-a", null).andExpect(status().isOk()).andReturn());
        JsonNode bodyB = json(getJson("/api/v1/publico/slug-prof-b", null).andExpect(status().isOk()).andReturn());

        assertThat(bodyA.get("titulo").asText()).isEqualTo("Titulo A");
        assertThat(bodyA.get("emailContato").asText()).isEqualTo("contato." + contaA.email());
        assertThat(bodyB.get("titulo").asText()).isEqualTo("Titulo B");
        assertThat(bodyB.get("emailContato").asText()).isEqualTo("contato." + contaB.email());
    }

    @Test
    void consultaPublicaRetornaApenasModalidadesPublicadas() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-modalidades", true);

        UUID publicada = inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);
        UUID naoPublicada = inserirModalidade(professorId, "Canto", "grupo", null, null, null, 45, false);

        JsonNode modalidades = json(getJson("/api/v1/publico/slug-modalidades", null).andExpect(status().isOk()).andReturn())
                .get("modalidades");

        assertThat(nos(modalidades)).extracting(n -> n.get("id").asText())
                .containsExactly(publicada.toString())
                .doesNotContain(naoPublicada.toString());
    }

    @Test
    void consultaPublicaComMostrarValoresTrueRetornaPrecoPersistido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-valores-on", true);

        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("150.00"), atualizadoEm, 60, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/slug-valores-on", null).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.get("valor").decimalValue()).isEqualByComparingTo("150.00");
        assertThat(Instant.parse(modalidade.get("valorAtualizadoEm").asText())).isEqualTo(atualizadoEm);
    }

    @Test
    void consultaPublicaComMostrarValoresFalseMascaraPreco() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-valores-off", false);

        inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("150.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/slug-valores-off", null).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.has("valor")).isTrue();
        assertThat(modalidade.has("valorAtualizadoEm")).isTrue();
        assertThat(modalidade.get("valor").isNull()).isTrue();
        assertThat(modalidade.get("valorAtualizadoEm").isNull()).isTrue();
    }

    @Test
    void consultaPublicaModalidadeSemPrecoRetornaCamposNull() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-sem-preco", true);

        inserirModalidade(professorId, "Teoria", "grupo", null, null, null, 45, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/slug-sem-preco", null).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.has("valor")).isTrue();
        assertThat(modalidade.has("valorAtualizadoEm")).isTrue();
        assertThat(modalidade.get("valor").isNull()).isTrue();
        assertThat(modalidade.get("valorAtualizadoEm").isNull()).isTrue();
    }

    @Test
    void ocultarPrecosNaConsultaPublicaNaoAlteraValoresPersistidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-nao-altera", false);

        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        UUID modalidadeId = inserirModalidade(professorId, "Violão", "individual", "Desc",
                new BigDecimal("150.00"), atualizadoEm, 60, true);

        getJson("/api/v1/publico/slug-nao-altera", null).andExpect(status().isOk());
        getJson("/api/v1/publico/slug-nao-altera", null).andExpect(status().isOk());

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor, valor_atualizado_em, publicada FROM modalidade_aula WHERE id_modalidade = ?", modalidadeId);
        assertThat(((BigDecimal) modalidadeDb.get("valor"))).isEqualByComparingTo("150.00");
        assertThat(((Timestamp) modalidadeDb.get("valor_atualizado_em")).toInstant()).isEqualTo(atualizadoEm);

        Map<String, Object> perfilDb = jdbcTemplate.queryForMap(
                "SELECT mostrar_valores, publicado FROM perfil_publico WHERE professor_id = ?", professorId);
        assertThat(perfilDb.get("mostrar_valores")).isEqualTo(false);
        assertThat(perfilDb.get("publicado")).isEqualTo(true);
    }

    @Test
    void consultaPublicaCorrespondeAoContratoPublicPage() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-contrato", true);
        jdbcTemplate.update("UPDATE perfil_publico SET titulo = ?, apresentacao = ?, whatsapp_numero = ?, whatsapp_mensagem = ? WHERE professor_id = ?",
                "Titulo", "Apresentação", "11988887777", "Olá", professorId);
        jdbcTemplate.update("UPDATE professor SET instagram_url = ? WHERE id_professor = ?",
                "https://instagram.com/prof", professorId);
        inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-contrato", null).andExpect(status().isOk()).andReturn());

        assertThat(campos(body)).containsExactlyInAnyOrder(
                "nome", "razaoSocial", "cnpj", "titulo", "apresentacao", "modalidades",
                "mostrarValores", "publicado", "emailContato", "telefoneContato", "instagramUrl",
                "whatsappNumero", "whatsappMensagem");

        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(campos(modalidade)).containsExactlyInAnyOrder(
                "id", "nome", "formato", "descricao", "valor", "valorAtualizadoEm", "duracaoMinutos", "publicada");
    }

    @Test
    void consultaPublicaNaoExpoeCamposAdministrativosOuInternos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-sem-admin", true);
        inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-sem-admin", null).andExpect(status().isOk()).andReturn());

        assertThat(campos(body)).doesNotContain("id", "slug", "publicadoEm", "criadoEm", "atualizadoEm",
                "professorId", "idProfessor", "idUsuario");
        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(campos(modalidade)).doesNotContain("criadoEm", "atualizadoEm", "professorId", "idProfessor");
    }

    @Test
    void consultaPublicaRetornaCamposObrigatoriosMesmoQuandoNulos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("""
                UPDATE perfil_publico
                   SET slug = ?, titulo = NULL, apresentacao = NULL, whatsapp_numero = NULL, whatsapp_mensagem = NULL,
                       mostrar_valores = FALSE, publicado = TRUE, publicado_em = ?
                 WHERE professor_id = ?
                """, "slug-nulos", Timestamp.from(Instant.parse("2026-11-20T10:00:00Z")), professorId);
        jdbcTemplate.update("""
                UPDATE professor
                   SET email_contato = NULL, telefone_contato = NULL, instagram_url = NULL
                 WHERE id_professor = ?
                """, professorId);

        JsonNode body = json(getJson("/api/v1/publico/slug-nulos", null).andExpect(status().isOk()).andReturn());

        assertThat(body.get("titulo").isNull()).isTrue();
        assertThat(body.get("apresentacao").isNull()).isTrue();
        assertThat(body.get("whatsappNumero").isNull()).isTrue();
        assertThat(body.get("whatsappMensagem").isNull()).isTrue();
        assertThat(body.get("emailContato").isNull()).isTrue();
        assertThat(body.get("telefoneContato").isNull()).isTrue();
        assertThat(body.get("instagramUrl").isNull()).isTrue();
        assertThat(body.get("mostrarValores").asBoolean()).isFalse();
        assertThat(body.get("publicado").asBoolean()).isTrue();
        assertThat(body.get("nome").isNull()).isFalse();
        assertThat(body.get("razaoSocial").isNull()).isFalse();
        assertThat(body.get("cnpj").isNull()).isFalse();
        assertThat(body.get("modalidades").isArray()).isTrue();
    }

    @Test
    void consultaPublicaModalidadePublicadaTemPublicadaTrue() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-pub-true", true);
        inserirModalidade(professorId, "Violão", "individual", null, null, null, 60, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/slug-pub-true", null).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.get("publicada").asBoolean()).isTrue();
        assertThat(modalidade.get("formato").asText()).isEqualTo("INDIVIDUAL");
    }

    @Test
    void getAdministrativoContinuaExigindoAutenticacao() throws Exception {
        getJson("/api/v1/publico/perfil", null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"));
    }

    @Test
    void postPublicacaoContinuaExigindoAutenticacao() throws Exception {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("slug", "slug-teste");
        request.put("titulo", "T");
        request.put("apresentacao", "A");
        request.put("whatsappNumero", "11999998888");
        request.put("whatsappMensagem", "M");
        request.put("mostrarValores", false);
        request.put("emailContato", "contato@exemplo.com");
        request.put("telefoneContato", "11999999999");
        request.put("instagramUrl", "https://instagram.com/exemplo");
        request.put("modalidades", List.of());

        postJson("/api/v1/publico/perfil/publicacao", request, csrf(), null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"));
    }

    @Test
    void consultaPublicaNaoModificaEstadoPersistido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-somente-leitura", true);
        inserirModalidade(professorId, "Violão", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        Map<String, Object> perfilAntes = jdbcTemplate.queryForMap("SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        List<Map<String, Object>> modalidadesAntes = jdbcTemplate.queryForList(
                "SELECT * FROM modalidade_aula WHERE professor_id = ? ORDER BY id_modalidade", professorId);

        getJson("/api/v1/publico/slug-somente-leitura", null).andExpect(status().isOk());
        getJson("/api/v1/publico/slug-somente-leitura", null).andExpect(status().isOk());

        Map<String, Object> perfilDepois = jdbcTemplate.queryForMap("SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        List<Map<String, Object>> modalidadesDepois = jdbcTemplate.queryForList(
                "SELECT * FROM modalidade_aula WHERE professor_id = ? ORDER BY id_modalidade", professorId);

        assertThat(perfilDepois).isEqualTo(perfilAntes);
        assertThat(modalidadesDepois).isEqualTo(modalidadesAntes);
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

    private UUID inserirModalidade(UUID professorId, String nome, String formato, String descricao,
            BigDecimal valor, Instant valorAtualizadoEm, Integer duracaoMinutos, boolean publicada) {
        UUID id = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, ?, ?, NULL, TRUE)
                """, id, professorId, nome, descricao, duracaoMinutos);

        if (publicada) {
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
                        if (valor == null) ps.setNull(5, java.sql.Types.NUMERIC); else ps.setBigDecimal(5, valor);
                        if (duracaoMinutos == null) ps.setNull(6, java.sql.Types.SMALLINT); else ps.setInt(6, duracaoMinutos);
                        ps.setBoolean(7, true);
                        ps.executeUpdate();
                    }
                    try (java.sql.PreparedStatement ps = con.prepareStatement(
                            "INSERT INTO perfil_publico_modalidade_formato (modalidade_publica_id, formato_publico) VALUES (?, ?)")) {
                        ps.setObject(1, modalidadePublicaId);
                        String formatoDb = switch (String.valueOf(formato).toLowerCase()) {
                            case "individual", "particular" -> "PARTICULAR";
                            case "grupo" -> "GRUPO";
                            default -> formato.toUpperCase();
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
        // n?o publicada: apenas cat?logo interno
        return id;
    }

    private JsonNode encontrarModalidade(JsonNode modalidades, UUID id) {
        for (JsonNode modalidade : modalidades) {
            if (id.toString().equals(modalidade.get("id").asText())) {
                return modalidade;
            }
        }
        throw new AssertionError("Modalidade não encontrada: " + id);
    }

    private List<String> campos(JsonNode node) {
        List<String> nomes = new ArrayList<>();
        node.properties().forEach(entry -> nomes.add(entry.getKey()));
        return nomes;
    }

    private List<JsonNode> nos(JsonNode array) {
        List<JsonNode> lista = new ArrayList<>();
        array.forEach(lista::add);
        return lista;
    }
}