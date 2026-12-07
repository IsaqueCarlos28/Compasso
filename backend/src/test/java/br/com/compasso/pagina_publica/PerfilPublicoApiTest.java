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
                """, "meu-slug", "Meu TÃ­tulo", "ApresentaÃ§Ã£o", "11999998888", "OlÃ¡",
                false, true, java.sql.Timestamp.from(Instant.parse("2026-11-20T10:00:00Z")), professorId);

        MvcResult resultado = getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("id").asText()).isNotBlank();
        assertThat(body.get("slug").asText()).isEqualTo("meu-slug");
        assertThat(body.get("titulo").asText()).isEqualTo("Meu TÃ­tulo");
        assertThat(body.get("apresentacao").asText()).isEqualTo("ApresentaÃ§Ã£o");
        assertThat(body.get("whatsappNumero").asText()).isEqualTo("11999998888");
        assertThat(body.get("whatsappMensagem").asText()).isEqualTo("OlÃ¡");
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

        UUID idPublicada = inserirModalidade(professorId, "ViolÃ£o", "individual", "Aulas", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);
        UUID idNaoPublicada = inserirModalidade(professorId, "Canto", "grupo", null, null, null, 45, false);

        MvcResult resultado = getJson("/api/v1/publico/perfil", conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidades = json(resultado).get("modalidades");
        assertThat(modalidades).hasSize(2);
        assertThat(nos(modalidades)).extracting(n -> n.get("id").asText())
                .containsExactlyInAnyOrder(idPublicada.toString(), idNaoPublicada.toString());

        JsonNode publicada = encontrarModalidade(modalidades, idPublicada);
        assertThat(publicada.get("nome").asText()).isEqualTo("ViolÃ£o");
        assertThat(publicada.get("formato").asText()).isEqualTo("INDIVIDUAL");
        assertThat(publicada.get("descricao").asText()).isEqualTo("Aulas");
        assertThat(publicada.get("duracaoMinutos").asInt()).isEqualTo(60);
        assertThat(publicada.get("publicada").asBoolean()).isTrue();
        assertThat(publicada.properties().stream().map(Map.Entry::getKey))
                .containsExactlyInAnyOrder("id", "nome", "formato", "descricao", "valor", "valorAtualizadoEm",
                        "duracaoMinutos", "publicada");

        JsonNode naoPublicada = encontrarModalidade(modalidades, idNaoPublicada);
        assertThat(naoPublicada.get("publicada").asBoolean()).isFalse();
        assertThat(naoPublicada.get("formato").asText()).isEqualTo("GRUPO");
    }

    @Test
    void consultaNaoRetornaModalidadesDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);

        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());

        UUID idA = inserirModalidade(professorA, "Piano", "individual", null, null, null, 30, true);
        UUID idB = inserirModalidade(professorB, "Bateria", "individual", null, null, null, 30, true);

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
        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        inserirModalidade(professorId, "ViolÃ£o", "individual", "Desc", new BigDecimal("150.00"), atualizadoEm, 60, true);

        JsonNode body = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn());
        assertThat(body.get("mostrarValores").asBoolean()).isFalse();

        JsonNode modalidade = body.get("modalidades").get(0);
        assertThat(modalidade.get("valor").decimalValue()).isEqualByComparingTo(new BigDecimal("150.00"));
        assertThat(Instant.parse(modalidade.get("valorAtualizadoEm").asText())).isEqualTo(atualizadoEm);
    }

    @Test
    void consultaExibeValoresQuandoMostrarValoresLigado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = TRUE WHERE professor_id = ?", professorId);
        Instant atualizadoEm = Instant.parse("2026-11-10T10:00:00Z");
        inserirModalidade(professorId, "ViolÃ£o", "individual", "Desc", new BigDecimal("150.00"), atualizadoEm, 60, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.get("valor").decimalValue()).isEqualByComparingTo(new BigDecimal("150.00"));
        assertThat(modalidade.get("valorAtualizadoEm").isNull()).isFalse();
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
        inserirModalidade(professorId, "ViolÃ£o", "individual", "Desc", new BigDecimal("100.00"),
                Instant.parse("2026-11-10T10:00:00Z"), 60, true);

        Map<String, Object> perfilAntes = jdbcTemplate.queryForMap(
                "SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        Map<String, Object> modalidadeAntes = jdbcTemplate.queryForMap(
                "SELECT * FROM modalidade_aula WHERE professor_id = ?", professorId);
        Integer totalPerfisAntes = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico", Integer.class);
        Integer totalModalidadesAntes = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM modalidade_aula", Integer.class);

        getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk());
        getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk());

        Map<String, Object> perfilDepois = jdbcTemplate.queryForMap(
                "SELECT * FROM perfil_publico WHERE professor_id = ?", professorId);
        Map<String, Object> modalidadeDepois = jdbcTemplate.queryForMap(
                "SELECT * FROM modalidade_aula WHERE professor_id = ?", professorId);
        Integer totalPerfisDepois = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM perfil_publico", Integer.class);
        Integer totalModalidadesDepois = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM modalidade_aula", Integer.class);

        assertThat(totalPerfisDepois).isEqualTo(totalPerfisAntes);
        assertThat(totalModalidadesDepois).isEqualTo(totalModalidadesAntes);
        assertThat(perfilDepois).isEqualTo(perfilAntes);
        assertThat(modalidadeDepois).isEqualTo(modalidadeAntes);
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
        inserirModalidade(professorId, "Teoria", "grupo", null, null, null, 45, true);

        JsonNode modalidade = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                .get("modalidades").get(0);

        assertThat(modalidade.has("valor")).isTrue();
        assertThat(modalidade.has("valorAtualizadoEm")).isTrue();
        assertThat(modalidade.get("valor").isNull()).isTrue();
        assertThat(modalidade.get("valorAtualizadoEm").isNull()).isTrue();
    }

    @Test
    void consultaRetornaModalidadeNaoPublicadaComPrecosPersistidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        jdbcTemplate.update("UPDATE perfil_publico SET mostrar_valores = FALSE WHERE professor_id = ?", professorId);
        Instant atualizadoEm = Instant.parse("2026-11-12T10:00:00Z");
        UUID idNaoPublicada = inserirModalidade(professorId, "Canto", "individual", "Desc",
                new BigDecimal("90.00"), atualizadoEm, 50, false);

        JsonNode modalidade = encontrarModalidade(
                json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn())
                        .get("modalidades"),
                idNaoPublicada);

        assertThat(modalidade.get("publicada").asBoolean()).isFalse();
        assertThat(modalidade.get("valor").decimalValue()).isEqualByComparingTo(new BigDecimal("90.00"));
        assertThat(Instant.parse(modalidade.get("valorAtualizadoEm").asText())).isEqualTo(atualizadoEm);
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
                    (id_modalidade, professor_id, nome, formato, descricao, valor, valor_atualizado_em,
                     duracao_minutos, publicada, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, id, professorId, nome, formato, descricao, valor,
                valorAtualizadoEm == null ? null : java.sql.Timestamp.from(valorAtualizadoEm),
                duracaoMinutos, publicada);
        return id;
    }

    private JsonNode encontrarModalidade(JsonNode modalidades, UUID id) {
        for (JsonNode modalidade : modalidades) {
            if (id.toString().equals(modalidade.get("id").asText())) {
                return modalidade;
            }
        }
        throw new AssertionError("Modalidade nÃ£o encontrada: " + id);
    }

    private List<JsonNode> nos(JsonNode array) {
        List<JsonNode> lista = new ArrayList<>();
        array.forEach(lista::add);
        return lista;
    }
}

