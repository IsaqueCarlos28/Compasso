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
        assertThat(bodyA.get("emailContato").asText()).isEqualTo("contato.prof+" + professorA + "@exemplo.test");
        assertThat(bodyB.get("titulo").asText()).isEqualTo("Titulo B");
        assertThat(bodyB.get("emailContato").asText()).isEqualTo("contato.prof+" + professorB + "@exemplo.test");
    }

    @Test
    void consultaPublicaRetornaApenasModalidadesPublicadas() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-modalidades", true);

        UUID publicada = inserirModalidade(professorId, "Viol?o", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);
        UUID naoPublicada = inserirModalidade(professorId, "Canto", "grupo", null, null, null, 45, false);

        JsonNode body = json(getJson("/api/v1/publico/slug-modalidades", null).andExpect(status().isOk()).andReturn());
        JsonNode modalidades = body.get("modalidades");

        assertThat(modalidades.size()).isEqualTo(1);
        assertThat(modalidades.get(0).get("id").asText()).isEqualTo(publicada.toString());
        assertThat(modalidades.get(0).get("nome").asText()).isEqualTo("Viol?o");
        assertThat(modalidades.get(0).get("publicada").asBoolean()).isTrue();
        for (JsonNode modalidade : modalidades) {
            assertThat(modalidade.get("id").asText()).isNotEqualTo(naoPublicada.toString());
        }
    }

    @Test
    void consultaPublicaComMostrarValoresTrueRetornaPrecoPersistido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-valores-on", true);

        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        inserirModalidade(professorId, "Viol?o", "individual", "Desc", new BigDecimal("150.00"), atualizadoEm, 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-valores-on", null).andExpect(status().isOk()).andReturn());
        JsonNode modalidade = body.get("modalidades").get(0);

        assertThat(body.get("mostrarValores").asBoolean()).isTrue();
        assertThat(modalidade.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        assertThat(modalidade.get("publicada").asBoolean()).isTrue();
    }

    @Test
    void consultaPublicaComMostrarValoresFalseMascaraPreco() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-valores-off", false);

        inserirModalidade(professorId, "Viol?o", "individual", "Desc", new BigDecimal("150.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-valores-off", null).andExpect(status().isOk()).andReturn());
        JsonNode modalidade = body.get("modalidades").get(0);

        assertThat(body.get("mostrarValores").asBoolean()).isFalse();
        // V8: valorReferencia sempre presente; null quando mostrarValores=false.
        assertThat(modalidade.has("valorReferencia")).isTrue();
        assertThat(modalidade.get("valorReferencia").isNull()).isTrue();
        assertThat(modalidade.get("publicada").asBoolean()).isTrue();
    }

    @Test
    void consultaPublicaModalidadeSemPrecoRetornaCamposNull() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-sem-preco", true);

        inserirModalidade(professorId, "Teoria", "grupo", null, null, null, 45, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-sem-preco", null).andExpect(status().isOk()).andReturn());
        JsonNode modalidade = body.get("modalidades").get(0);

        assertThat(modalidade.has("valorReferencia")).isTrue();
        assertThat(modalidade.get("valorReferencia").isNull()).isTrue();
        assertThat(modalidade.get("publicada").asBoolean()).isTrue();
    }

    @Test
    void ocultarPrecosNaConsultaPublicaNaoAlteraValoresPersistidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-nao-altera", false);

        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        UUID modalidadePublicaId = inserirModalidade(professorId, "Viol?o", "individual", "Desc",
                new BigDecimal("150.00"), atualizadoEm, 60, true);

        getJson("/api/v1/publico/slug-nao-altera", null).andExpect(status().isOk());
        getJson("/api/v1/publico/slug-nao-altera", null).andExpect(status().isOk());

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia, publicada FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", modalidadePublicaId);
        assertThat(((BigDecimal) modalidadeDb.get("valor_referencia"))).isEqualByComparingTo("150.00");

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
                "Titulo", "Apresenta??o", "11988887777", "Ol?", professorId);
        jdbcTemplate.update("UPDATE professor SET instagram_url = ? WHERE id_professor = ?",
                "https://instagram.com/prof", professorId);
        inserirModalidade(professorId, "Viol?o", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-contrato", null).andExpect(status().isOk()).andReturn());

        assertThat(campos(body)).containsExactlyInAnyOrder(
                "nome", "razaoSocial", "cnpj", "titulo", "apresentacao", "modalidades",
                "mostrarValores", "publicado", "emailContato", "telefoneContato", "instagramUrl",
                "whatsappNumero", "whatsappMensagem");

        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(campos(modalidade)).containsExactlyInAnyOrder(
                "id", "nome", "descricao", "valorReferencia", "formatosPublicos", "duracaoMinutos", "publicada");
    }

    @Test
    void consultaPublicaNaoExpoeCamposAdministrativosOuInternos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-sem-admin", true);
        inserirModalidade(professorId, "Viol?o", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-sem-admin", null).andExpect(status().isOk()).andReturn());

        assertThat(campos(body)).doesNotContain("id", "slug", "publicadoEm", "criadoEm", "atualizadoEm",
                "professorId", "idProfessor", "idUsuario");
        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(campos(modalidade)).doesNotContain("criadoEm", "atualizadoEm", "professorId", "idProfessor", "valor", "valorAtualizadoEm", "formato");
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
    }

    @Test
    void consultaPublicaNaoModificaEstadoPersistido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-sem-efeito", true);
        inserirModalidade(professorId, "Piano", "individual", "Desc", new BigDecimal("120.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        Snapshot antes = snapshot(professorId);

        getJson("/api/v1/publico/slug-sem-efeito", null).andExpect(status().isOk());
        getJson("/api/v1/publico/slug-sem-efeito", null).andExpect(status().isOk());

        assertThat(snapshot(professorId)).isEqualTo(antes);
    }

    @Test
    void consultaPublicaModalidadePublicadaTemPublicadaTrue() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-pub-true", true);
        inserirModalidade(professorId, "Viol?o", "individual", null, null, null, 60, true);

        JsonNode body = json(getJson("/api/v1/publico/slug-pub-true", null).andExpect(status().isOk()).andReturn());
        JsonNode modalidade = body.get("modalidades").get(0);

        assertThat(modalidade.get("publicada").asBoolean()).isTrue();
        assertThat(modalidade.has("valorReferencia")).isTrue();
    }

    @Test
    void consultaPublicaNaoConfiaEmPublicadaEmDoRequest() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        // V8: endpoint de publica??o ? /publico/perfil/publicacao
        String caminho = "/api/v1/publico/perfil/publicacao";
        postJson(caminho, payloadPublicacaoComPublicadoEm(), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void consultaPublicaIgnoraQueryParamDesconhecido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        publicarPerfil(professorId, "slug-param-desconhecido", true);

        // V8/OpenAPI: consulta p?blica n?o define query params; par?metros desconhecidos s?o ignorados.
        getJson("/api/v1/publico/slug-param-desconhecido?mostrarValores=false", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mostrarValores").value(true));
    }

    // --- helpers ---

    private void publicarPerfil(UUID professorId, String slug, boolean mostrarValores) {
        jdbcTemplate.update("UPDATE professor SET email_contato = ? WHERE id_professor = ?",
                "contato.prof+" + professorId + "@exemplo.test", professorId);
        jdbcTemplate.update("""
                UPDATE perfil_publico
                   SET slug = ?, titulo = ?, apresentacao = ?, whatsapp_numero = ?, whatsapp_mensagem = ?,
                       mostrar_valores = ?, publicado = TRUE, publicado_em = ?, atualizado_em = CURRENT_TIMESTAMP
                 WHERE professor_id = ?
                """, slug, "Professor", "Aulas personalizadas.", "11988887777", "Ol?, tenho interesse nas aulas.",
                mostrarValores, Timestamp.from(Instant.parse("2026-11-20T10:00:00Z")), professorId);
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

    private Snapshot snapshot(UUID professorId) {
        Map<String, Object> perfil = jdbcTemplate.queryForMap("""
                SELECT slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, mostrar_valores, publicado,
                       publicado_em, criado_em, atualizado_em
                  FROM perfil_publico
                 WHERE professor_id = ?
                """, professorId);
        List<Map<String, Object>> modalidades = jdbcTemplate.queryForList("""
                SELECT id_modalidade_publica, nome, descricao, valor_referencia, duracao_minutos, publicada, criado_em, atualizado_em
                  FROM perfil_publico_modalidade
                 WHERE perfil_id = (SELECT id_perfil FROM perfil_publico WHERE professor_id = ?)
                 ORDER BY id_modalidade_publica
                """, professorId);
        List<Map<String, Object>> formatos = jdbcTemplate.queryForList("""
                SELECT f.modalidade_publica_id, f.formato_publico
                  FROM perfil_publico_modalidade_formato f
                  JOIN perfil_publico_modalidade m ON m.id_modalidade_publica = f.modalidade_publica_id
                 WHERE m.perfil_id = (SELECT id_perfil FROM perfil_publico WHERE professor_id = ?)
                 ORDER BY f.modalidade_publica_id, f.formato_publico
                """, professorId);
        return new Snapshot(perfil, modalidades, formatos);
    }

    private record Snapshot(Map<String, Object> perfil, List<Map<String, Object>> modalidades, List<Map<String, Object>> formatos) {}

    private Map<String, Object> payloadPublicacaoComPublicadoEm() {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("slug", "slug-invalido");
        corpo.put("titulo", "Titulo");
        corpo.put("apresentacao", "Apresenta??o");
        corpo.put("whatsappNumero", "11988887777");
        corpo.put("whatsappMensagem", "Ol?");
        corpo.put("mostrarValores", true);
        corpo.put("publicado", true);
        corpo.put("publicadoEm", "2026-11-20T10:00:00Z");
        corpo.put("emailContato", "contato@exemplo.test");
        corpo.put("telefoneContato", "11988887777");
        corpo.put("instagramUrl", "https://instagram.com/prof");
        corpo.put("modalidades", List.of());
        return corpo;
    }

    private List<String> campos(JsonNode node) {
        List<String> nomes = new ArrayList<>();
        node.properties().forEach(entry -> nomes.add(entry.getKey()));
        return nomes;
    }
}
