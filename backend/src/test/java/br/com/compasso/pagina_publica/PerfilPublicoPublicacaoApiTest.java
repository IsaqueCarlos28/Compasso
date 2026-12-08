package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

class PerfilPublicoPublicacaoApiTest extends AbstractApiIntegrationTest {

    private static final String CAMINHO = "/api/v1/publico/perfil/publicacao";

    @Test
    void publicacaoSemSessaoRetorna401() throws Exception {
        postJson(CAMINHO, requestValido("slug-sem-sessao", List.of()), csrf(), null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void publicacaoComSessaoValidaPersisteSnapshotERetorna200() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        UUID idExistente = inserirModalidade(professorId, "Violão", "individual", "Desc antiga",
                new BigDecimal("100.00"), Instant.parse("2026-11-10T10:00:00Z"), 60, true);
        UUID idOmitida = inserirModalidade(professorId, "Piano", "grupo", "Será despublicada",
                new BigDecimal("80.00"), Instant.parse("2026-11-11T10:00:00Z"), 45, true);

        Map<String, Object> modalidadeExistente = modalidade(idExistente, "Violão Premium", "INDIVIDUAL",
                "Nova desc", new BigDecimal("120.00"), 50, true);
        Map<String, Object> modalidadeNova = modalidade(null, "Canto", "GRUPO", null, null, 30, false);
        Map<String, Object> request = requestValido("meu-slug-publicado", List.of(modalidadeExistente, modalidadeNova));
        request.put("titulo", "Título Publicado");
        request.put("apresentacao", "Apresentação");
        request.put("whatsappNumero", "11988887777");
        request.put("whatsappMensagem", "Olá");
        request.put("mostrarValores", true);
        request.put("emailContato", "publico@exemplo.com");
        request.put("telefoneContato", "11911112222");
        request.put("instagramUrl", "https://instagram.com/prof");

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("slug").asText()).isEqualTo("meu-slug-publicado");
        assertThat(body.get("titulo").asText()).isEqualTo("Título Publicado");
        assertThat(body.get("apresentacao").asText()).isEqualTo("Apresentação");
        assertThat(body.get("whatsappNumero").asText()).isEqualTo("11988887777");
        assertThat(body.get("whatsappMensagem").asText()).isEqualTo("Olá");
        assertThat(body.get("mostrarValores").asBoolean()).isTrue();
        assertThat(body.get("publicado").asBoolean()).isTrue();
        assertThat(body.get("publicadoEm").isNull()).isFalse();
        assertThat(body.get("emailContato").asText()).isEqualTo("publico@exemplo.com");
        assertThat(body.get("telefoneContato").asText()).isEqualTo("11911112222");
        assertThat(body.get("instagramUrl").asText()).isEqualTo("https://instagram.com/prof");

        Map<String, Object> professor = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?",
                professorId);
        assertThat(professor.get("email_contato")).isEqualTo("publico@exemplo.com");
        assertThat(professor.get("telefone_contato")).isEqualTo("11911112222");
        assertThat(professor.get("instagram_url")).isEqualTo("https://instagram.com/prof");

        Map<String, Object> perfil = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, mostrar_valores, publicado, publicado_em "
                        + "FROM perfil_publico WHERE professor_id = ?",
                professorId);
        assertThat(perfil.get("slug")).isEqualTo("meu-slug-publicado");
        assertThat(perfil.get("titulo")).isEqualTo("Título Publicado");
        assertThat(perfil.get("mostrar_valores")).isEqualTo(true);
        assertThat(perfil.get("publicado")).isEqualTo(true);
        assertThat(perfil.get("publicado_em")).isNotNull();

        JsonNode modalidades = body.get("modalidades");
        // V8: snapshot substitui o conjunto de c?pias; item omitido n?o permanece.
        assertThat(modalidades).hasSize(2);
        JsonNode atualizada = encontrarModalidade(modalidades, idExistente);
        assertThat(atualizada.get("nome").asText()).isEqualTo("Violão Premium");
        assertThat(atualizada.get("formatosPublicos").get(0).asText()).isEqualTo("PARTICULAR");
        assertThat(atualizada.get("descricao").asText()).isEqualTo("Nova desc");
        assertThat(atualizada.get("valorReferencia").decimalValue()).isEqualByComparingTo("120.00");
        assertThat(atualizada.get("duracaoMinutos").asInt()).isEqualTo(50);
        assertThat(atualizada.get("publicada").asBoolean()).isTrue();
        // V8: valorAtualizadoEm removido.

        assertThat(nos(modalidades)).extracting(n -> n.get("id").asText()).doesNotContain(idOmitida.toString());

        JsonNode nova = nos(modalidades).stream()
                .filter(n -> !idExistente.toString().equals(n.get("id").asText()))
                .findFirst().orElseThrow();
        assertThat(nova.get("nome").asText()).isEqualTo("Canto");
        assertThat(nova.get("formatosPublicos").get(0).asText()).isEqualTo("GRUPO");
        assertThat(nova.get("publicada").asBoolean()).isFalse();

        Integer omitidaExiste = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                Integer.class, idOmitida);
        // V8: snapshot substitui c?pias; omitida removida.
        assertThat(omitidaExiste).isZero();
    }

    @Test
    void publicacaoNormalizaContatosFormatadosAntesDaValidacao() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        String slug = "slug-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> request = requestValido(slug, List.of());
        request.put("titulo", "  Título  ");
        request.put("whatsappNumero", "(11) 98888-7777");
        request.put("emailContato", "  Publico@Exemplo.COM  ");
        request.put("telefoneContato", "(11) 91111-2222");
        request.put("instagramUrl", "  https://instagram.com/prof  ");

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        UUID professorId = idProfessorPorEmail(conta.email());
        Map<String, Object> perfil = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, whatsapp_numero FROM perfil_publico WHERE professor_id = ?", professorId);
        assertThat(perfil.get("slug")).isEqualTo(slug);
        assertThat(perfil.get("titulo")).isEqualTo("Título");
        assertThat(perfil.get("whatsapp_numero")).isEqualTo("11988887777");

        Map<String, Object> professor = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?",
                professorId);
        assertThat(professor.get("email_contato")).isEqualTo("publico@exemplo.com");
        assertThat(professor.get("telefone_contato")).isEqualTo("11911112222");
        assertThat(professor.get("instagram_url")).isEqualTo("https://instagram.com/prof");
    }

    @Test
    void emailContatoOpcionalVazioEspacosENuloEhAceitoEViraNuloNoBanco() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        for (Object valor : new Object[] { "", "   ", null }) {
            Map<String, Object> request = requestValido(
                    "slug-" + UUID.randomUUID().toString().substring(0, 8), List.of());
            request.put("emailContato", valor);

            postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                    .andExpect(status().isOk());

            assertThat(jdbcTemplate.queryForObject(
                    "SELECT email_contato FROM professor WHERE id_professor = ?", String.class, professorId))
                    .isNull();
        }
    }

    @Test
    void emailContatoOmitidoEhRejeitadoPeloContrato() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        Map<String, Object> request = requestValido(
                "slug-" + UUID.randomUUID().toString().substring(0, 8), List.of());
        request.remove("emailContato");

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andReturn();

        assertThat(json(resultado).get("code").asText()).isEqualTo("MALFORMED_JSON");
    }

    @Test
    void publicacaoNaoAlteraDadosDeOutroProfessor() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);
        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());

        String slugA = "slug-a-" + UUID.randomUUID().toString().substring(0, 8);
        String slugB = "slug-b-" + UUID.randomUUID().toString().substring(0, 8);
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ? WHERE professor_id = ?", slugA, "A", professorA);
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ? WHERE professor_id = ?", slugB, "B", professorB);
        inserirModalidade(professorA, "Mod A", "individual", null, null, null, 30, true);
        UUID idB = inserirModalidade(professorB, "Mod B", "individual", null, null, null, 30, true);

        Map<String, Object> request = requestValido("slug-a-novo-" + UUID.randomUUID().toString().substring(0, 8), List.of());
        request.put("titulo", "Novo A");
        request.put("emailContato", "novo-a@exemplo.com");

        postJson(CAMINHO, request, contaA.csrf(), contaA.sessao()).andExpect(status().isOk());

        Map<String, Object> perfilB = jdbcTemplate.queryForMap(
                "SELECT slug, titulo FROM perfil_publico WHERE professor_id = ?", professorB);
        assertThat(perfilB.get("slug")).isEqualTo(slugB);
        assertThat(perfilB.get("titulo")).isEqualTo("B");
        Map<String, Object> professorBDados = jdbcTemplate.queryForMap(
                "SELECT email_contato FROM professor WHERE id_professor = ?", professorB);
        assertThat(professorBDados.get("email_contato")).isEqualTo("contato." + contaB.email());
        Integer modBCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico_modalidade WHERE perfil_id = (SELECT id_perfil FROM perfil_publico WHERE professor_id = ?) AND id_modalidade_publica = ? AND publicada = TRUE",
                Integer.class, professorB, idB);
        assertThat(modBCount).isEqualTo(1);
    }

    @Test
    void publicacaoComModalidadeDeOutroProfessorRetorna404ENaoAltera() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);
        UUID professorB = idProfessorPorEmail(contaB.email());
        UUID idModalidadeB = inserirModalidade(professorB, "Secreta B", "individual", null, null, null, 30, true);

        Map<String, Object> request = requestValido("slug-a-tenta", List.of(
                modalidade(idModalidadeB, "Tentativa", "INDIVIDUAL", null, null, 30, true)));

        postJson(CAMINHO, request, contaA.csrf(), contaA.sessao())
                .andExpect(status().isNotFound());

        Integer aindaPublicada = jdbcTemplate.queryForObject(
                "SELECT CASE WHEN publicada THEN 1 ELSE 0 END FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                Integer.class, idModalidadeB);
        assertThat(aindaPublicada).isEqualTo(1);
        String nomeB = jdbcTemplate.queryForObject(
                "SELECT nome FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", String.class, idModalidadeB);
        assertThat(nomeB).isEqualTo("Secreta B");
    }

    @Test
    void publicacaoRejeitaPropriedadeDesconhecida() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        Map<String, Object> request = requestValido("slug-prop", List.of());
        request.put("campoInexistente", "x");

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaModalidadeComIdDuplicado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        UUID id = inserirModalidade(professorId, "M", "individual", null, null, null, 30, true);

        Map<String, Object> request = requestValido("slug-dup", List.of(
                modalidade(id, "M1", "INDIVIDUAL", null, null, 30, true),
                modalidade(id, "M2", "INDIVIDUAL", null, null, 30, true)));

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaModalidadeInexistente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = requestValido("slug-inexistente", List.of(
                modalidade(UUID.randomUUID(), "X", "INDIVIDUAL", null, null, 30, true)));

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isNotFound());
    }

    @Test
    void publicacaoRejeitaFormatoInvalidoEValorNegativo() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> invalida = modalidade(null, "M", "INVALIDO", null, new BigDecimal("-1"), 30, true);
        Map<String, Object> request = requestValido("slug-val", List.of(invalida));

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoAceitaEPersisteValorQuandoMostrarValoresDesligado() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Map<String, Object> request = requestValido("slug-mv", List.of(
                modalidade(null, "M", "INDIVIDUAL", "Desc", new BigDecimal("10.00"), 30, true)));
        request.put("mostrarValores", false);

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("mostrarValores").asBoolean()).isFalse();
        JsonNode modalidadeResposta = body.get("modalidades").get(0);
        assertThat(modalidadeResposta.get("valorReferencia").decimalValue()).isEqualByComparingTo("10.00");
        // V8: valorAtualizadoEm removido; valorReferencia persiste na copia.

        UUID modalidadeId = UUID.fromString(modalidadeResposta.get("id").asText());
        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor, publicada FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                modalidadeId);
        assertThat(((BigDecimal) modalidadeDb.get("valor"))).isEqualByComparingTo("10.00");
        // V8: valor_atualizado_em removido.
        assertThat(modalidadeDb.get("publicada")).isEqualTo(true);
    }

    @Test
    void publicacaoRejeitaEmailEUrlInvalidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = requestValido("slug-email", List.of());
        request.put("emailContato", "nao-e-email");
        request.put("instagramUrl", "invalido");

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaCamposObrigatoriosAusentesEInvalidos() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = new LinkedHashMap<>();
        request.put("slug", "");
        request.put("titulo", null);
        request.put("apresentacao", null);
        request.put("whatsappNumero", "abc");
        request.put("whatsappMensagem", null);
        request.put("mostrarValores", null);
        request.put("emailContato", null);
        request.put("telefoneContato", "1234567890123456789012345678901");
        request.put("instagramUrl", null);
        request.put("modalidades", null);

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaLimitesEValoresInvalidosDeModalidade() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> modalidade = modalidade(null, "N".repeat(101), "INDIVIDUAL", null, new BigDecimal("1.00"), 0, true);
        Map<String, Object> request = requestValido("slug-limites", List.of(modalidade));

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaPropriedadeDesconhecidaNaModalidade() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> modalidade = modalidade(null, "M", "INDIVIDUAL", null, null, 30, true);
        modalidade.put("extra", "x");
        Map<String, Object> request = requestValido("slug-extra-mod", List.of(modalidade));

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoConflitoDeSlugRetorna409ERollbackCompleto() throws Exception {
        ContaTeste contaA = contaAutenticada();
        ContaTeste contaB = contaAutenticada();
        aceitarDocumentosLegais(contaA);
        aceitarDocumentosLegais(contaB);
        UUID professorA = idProfessorPorEmail(contaA.email());
        UUID professorB = idProfessorPorEmail(contaB.email());

        String slugOcupado = "slug-ocupado-" + UUID.randomUUID().toString().substring(0, 8);
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ? WHERE professor_id = ?", slugOcupado, professorA);

        // Estado anterior de B
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ?, publicado = FALSE, publicado_em = NULL WHERE professor_id = ?",
                "slug-b-original-" + UUID.randomUUID().toString().substring(0, 8), "Titulo B", professorB);
        jdbcTemplate.update("UPDATE professor SET email_contato = ?, telefone_contato = ?, instagram_url = ? WHERE id_professor = ?",
                "b@antes.com", "111", "https://instagram.com/antes", professorB);
        UUID modalidadeBOmitida = inserirModalidade(professorB, "Omitida", "individual", null, null, null, 30, true);

        Map<String, Object> perfilAntes = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, publicado, publicado_em FROM perfil_publico WHERE professor_id = ?", professorB);
        Map<String, Object> profAntes = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?", professorB);
        Integer modalidadesAntes = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM modalidade_aula WHERE professor_id = ?", Integer.class, professorB);

        Map<String, Object> request = requestValido(slugOcupado, List.of(
                modalidade(null, "Nova B", "INDIVIDUAL", null, null, 30, true)));
        request.put("titulo", "Titulo B Novo");
        request.put("emailContato", "b@depois.com");
        request.put("telefoneContato", "222");
        request.put("instagramUrl", "https://instagram.com/depois");

        postJson(CAMINHO, request, contaB.csrf(), contaB.sessao())
                .andExpect(status().isConflict());

        Map<String, Object> perfilDepois = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, publicado, publicado_em FROM perfil_publico WHERE professor_id = ?", professorB);
        Map<String, Object> profDepois = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?", professorB);
        Integer modalidadesDepois = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM modalidade_aula WHERE professor_id = ?", Integer.class, professorB);
        Integer omitidaPublicada = jdbcTemplate.queryForObject(
                "SELECT CASE WHEN publicada THEN 1 ELSE 0 END FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                Integer.class, modalidadeBOmitida);

        assertThat(perfilDepois).isEqualTo(perfilAntes);
        assertThat(profDepois).isEqualTo(profAntes);
        assertThat(modalidadesDepois).isEqualTo(modalidadesAntes);
        assertThat(omitidaPublicada).isEqualTo(1);
    }

    @Test
    void publicacaoFalhaAoPersistirModalidadeProvocaRollbackCompleto() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        String slugOriginal = "slug-original-" + UUID.randomUUID().toString().substring(0, 8);
        jdbcTemplate.update("UPDATE perfil_publico SET slug = ?, titulo = ?, publicado = TRUE, publicado_em = ? WHERE professor_id = ?",
                slugOriginal, "Titulo Original", Timestamp.from(Instant.parse("2026-01-01T10:00:00Z")), professorId);
        jdbcTemplate.update("UPDATE professor SET email_contato = ?, telefone_contato = ?, instagram_url = ? WHERE id_professor = ?",
                "antes@exemplo.com", "111", "https://instagram.com/antes", professorId);
        UUID modalidadeExistente = inserirModalidade(professorId, "Existente", "individual", "desc",
                new BigDecimal("50.00"), Instant.parse("2026-01-01T10:00:00Z"), 60, true);

        Map<String, Object> perfilAntes = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, mostrar_valores, publicado, publicado_em FROM perfil_publico WHERE professor_id = ?",
                professorId);
        Map<String, Object> profAntes = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?",
                professorId);
        Map<String, Object> modalidadeAntes = jdbcTemplate.queryForMap(
                "SELECT nome, descricao, valor_referencia, duracao_minutos, publicada FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                modalidadeExistente);
        Integer totalModalidadesAntes = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico_modalidade WHERE perfil_id = (SELECT id_perfil FROM perfil_publico WHERE professor_id = ?)", Integer.class, professorId);

        jdbcTemplate.execute("CREATE OR REPLACE FUNCTION falhar_modalidade_teste() RETURNS trigger AS $$ BEGIN IF NEW.nome = 'FALHAR' THEN RAISE EXCEPTION 'falha controlada'; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;");
        jdbcTemplate.execute("DROP TRIGGER IF EXISTS trg_falhar_modalidade_teste ON perfil_publico_modalidade;");
        jdbcTemplate.execute("CREATE TRIGGER trg_falhar_modalidade_teste BEFORE INSERT OR UPDATE ON perfil_publico_modalidade FOR EACH ROW EXECUTE FUNCTION falhar_modalidade_teste();");
        try {
            Map<String, Object> request = requestValido("slug-novo-" + UUID.randomUUID().toString().substring(0, 8), List.of(
                    modalidade(null, "Nova Que Nao Deve Ficar", "GRUPO", null, null, 30, true),
                    modalidade(modalidadeExistente, "FALHAR", "INDIVIDUAL", "nova", new BigDecimal("99.00"), 30, true)));
            request.put("titulo", "Titulo Novo");
            request.put("emailContato", "depois@exemplo.com");
            request.put("telefoneContato", "222");
            request.put("instagramUrl", "https://instagram.com/depois");

            postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                    .andExpect(status().is5xxServerError());
        } finally {
            jdbcTemplate.execute("DROP TRIGGER IF EXISTS trg_falhar_modalidade_teste ON perfil_publico_modalidade;");
            jdbcTemplate.execute("DROP FUNCTION IF EXISTS falhar_modalidade_teste();");
        }

        Map<String, Object> perfilDepois = jdbcTemplate.queryForMap(
                "SELECT slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, mostrar_valores, publicado, publicado_em FROM perfil_publico WHERE professor_id = ?",
                professorId);
        Map<String, Object> profDepois = jdbcTemplate.queryForMap(
                "SELECT email_contato, telefone_contato, instagram_url FROM professor WHERE id_professor = ?",
                professorId);
        Map<String, Object> modalidadeDepois = jdbcTemplate.queryForMap(
                "SELECT nome, descricao, valor_referencia, duracao_minutos, publicada FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?",
                modalidadeExistente);
        Integer totalModalidadesDepois = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico_modalidade WHERE perfil_id = (SELECT id_perfil FROM perfil_publico WHERE professor_id = ?)", Integer.class, professorId);

        assertThat(perfilDepois).isEqualTo(perfilAntes);
        assertThat(profDepois).isEqualTo(profAntes);
        assertThat(modalidadeDepois).isEqualTo(modalidadeAntes);
        assertThat(totalModalidadesDepois).isEqualTo(totalModalidadesAntes);
    }

    @Test
    void publicacaoValidaLimitesDeDuracaoDaModalidade() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        for (Integer duracao : List.of(1, 32767)) {
            Map<String, Object> request = requestValido("slug-duracao-ok-" + duracao, List.of(
                    modalidade(null, "M", "INDIVIDUAL", null, null, duracao, true)));
            postJson(CAMINHO, request, conta.csrf(), conta.sessao()).andExpect(status().isOk());
        }

        Map<String, Object> requestNull = requestValido("slug-duracao-null", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, null, null, true)));
        postJson(CAMINHO, requestNull, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Integer totalAntes = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM modalidade_aula WHERE professor_id = ?", Integer.class, professorId);

        for (Integer duracaoInvalida : List.of(0, -1, 32768)) {
            Map<String, Object> request = requestValido("slug-duracao-inv-" + duracaoInvalida, List.of(
                    modalidade(null, "Invalida", "INDIVIDUAL", null, null, duracaoInvalida, true)));
            postJson(CAMINHO, request, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());
        }

        Integer totalDepois = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM modalidade_aula WHERE professor_id = ?", Integer.class, professorId);
        assertThat(totalDepois).isEqualTo(totalAntes);
    }

    @Test
    void publicacaoValidaLimitesDeCanaisDeContato() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        // @Email (Jakarta/Hibernate) aplica regras de formato, incluindo limite de 64 chars no local-part.
        // Um endereço com 254 chars totais e local-part longo pode ser rejeitado por formato, não por tamanho.
        // Usamos um e-mail válido próximo/compatível com o limite e comprovamos rejeição acima de 254.
        String emailValidoNoLimite = "a".repeat(64) + "@" + "b".repeat(63) + "." + "c".repeat(63) + "."
                + "d".repeat(57) + ".com"; // 254 chars, labels DNS válidos
        assertThat(emailValidoNoLimite).hasSize(254);
        Map<String, Object> ok = requestValido("slug-contato-ok", List.of());
        ok.put("emailContato", emailValidoNoLimite);
        ok.put("telefoneContato", "1".repeat(30));
        ok.put("instagramUrl", "https://instagram.com/" + "a".repeat(478)); // 500
        assertThat(ok.get("instagramUrl").toString()).hasSize(500);
        postJson(CAMINHO, ok, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> emailLongo = requestValido("slug-email-longo", List.of());
        emailLongo.put("emailContato", ("a".repeat(243)) + "@exemplo.com"); // 255
        postJson(CAMINHO, emailLongo, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> instaLongo = requestValido("slug-insta-longo", List.of());
        instaLongo.put("instagramUrl", "https://instagram.com/" + "a".repeat(479)); // 501
        postJson(CAMINHO, instaLongo, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> instaEsquema = requestValido("slug-insta-esquema", List.of());
        instaEsquema.put("instagramUrl", "ftp://instagram.com/perfil");
        postJson(CAMINHO, instaEsquema, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> telOk = requestValido("slug-tel-ok", List.of());
        telOk.put("telefoneContato", "9".repeat(30));
        postJson(CAMINHO, telOk, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> telLongo = requestValido("slug-tel-longo", List.of());
        telLongo.put("telefoneContato", "9".repeat(31));
        postJson(CAMINHO, telLongo, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaPropriedadeObrigatoriaAusenteMasAceitaNullQuandoPermitido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> semTitulo = requestValido("slug-sem-titulo", List.of());
        semTitulo.remove("titulo");
        postJson(CAMINHO, semTitulo, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> tituloNull = requestValido("slug-titulo-null", List.of());
        tituloNull.put("titulo", null);
        tituloNull.put("apresentacao", null);
        tituloNull.put("whatsappNumero", null);
        tituloNull.put("whatsappMensagem", null);
        tituloNull.put("emailContato", null);
        tituloNull.put("telefoneContato", null);
        tituloNull.put("instagramUrl", null);
        postJson(CAMINHO, tituloNull, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> mostrarValoresNull = requestValido("slug-mv-null", List.of());
        mostrarValoresNull.put("mostrarValores", null);
        postJson(CAMINHO, mostrarValoresNull, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> modalidadeSemDescricao = modalidade(null, "M", "INDIVIDUAL", null, null, 30, true);
        modalidadeSemDescricao.remove("descricao");
        Map<String, Object> requestModalidade = requestValido("slug-mod-sem-desc", List.of(modalidadeSemDescricao));
        postJson(CAMINHO, requestModalidade, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaPropriedadeDesconhecidaDeValorAtualizadoEm() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> mod = modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("10.00"), 30, true);
        mod.put("valorAtualizadoEm", "2026-11-22T10:00:00Z");
        Map<String, Object> request = requestValido("slug-vau", List.of(mod));
        postJson(CAMINHO, request, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoControlaValorAtualizadoEmConformeAlteracaoEfetiva() throws Exception {
        // V8: n?o existe valorAtualizadoEm; valida persist?ncia/remo??o de valorReferencia no snapshot.
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        UUID idComPreco = inserirModalidade(idProfessorPorEmail(conta.email()), "Com preco", "individual", null,
                new BigDecimal("10.00"), Instant.parse("2026-01-01T10:00:00Z"), 30, true);
        UUID idRemoverPreco = inserirModalidade(idProfessorPorEmail(conta.email()), "Remover preco", "individual", null,
                new BigDecimal("20.00"), Instant.parse("2026-01-02T10:00:00Z"), 30, true);

        Map<String, Object> novaComPreco = modalidade(null, "Nova com preco", "INDIVIDUAL", null, new BigDecimal("15.00"), 30, true);
        Map<String, Object> novaSemPreco = modalidade(null, "Nova sem preco", "INDIVIDUAL", null, null, 30, true);
        Map<String, Object> alteraPreco = modalidade(idComPreco, "Com preco", "INDIVIDUAL", null, new BigDecimal("11.00"), 30, true);
        Map<String, Object> removePreco = modalidade(idRemoverPreco, "Remover preco", "INDIVIDUAL", null, null, 30, true);

        Map<String, Object> request = requestValido("slug-vref-regra", List.of(novaComPreco, novaSemPreco, alteraPreco, removePreco));
        request.put("mostrarValores", true);

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode body = json(resultado);

        JsonNode criadaComPreco = nos(body.get("modalidades")).stream()
                .filter(n -> "Nova com preco".equals(n.get("nome").asText())).findFirst().orElseThrow();
        assertThat(criadaComPreco.get("valorReferencia").decimalValue()).isEqualByComparingTo("15.00");

        JsonNode criadaSemPreco = nos(body.get("modalidades")).stream()
                .filter(n -> "Nova sem preco".equals(n.get("nome").asText())).findFirst().orElseThrow();
        assertThat(criadaSemPreco.get("valorReferencia").isNull()).isTrue();

        JsonNode alterada = encontrarModalidade(body.get("modalidades"), idComPreco);
        assertThat(alterada.get("valorReferencia").decimalValue()).isEqualByComparingTo("11.00");

        JsonNode removida = encontrarModalidade(body.get("modalidades"), idRemoverPreco);
        assertThat(removida.get("valorReferencia").isNull()).isTrue();
    }

    @Test
    void publicacaoComMostrarValoresFalseRetornaCamposDePrecoPresentesQuandoInexistente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        UUID modalidadeId = inserirModalidade(professorId, "Teoria", "grupo", null, null, null, 45, true);

        Map<String, Object> request = requestValido("slug-sem-preco-oculto", List.of(
                modalidade(modalidadeId, "Teoria", "GRUPO", null, null, 45, true)));
        request.put("mostrarValores", false);

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidadeResposta = encontrarModalidade(json(resultado).get("modalidades"), modalidadeId);
        assertThat(modalidadeResposta.has("valorReferencia")).isTrue();
        // V8: valorAtualizadoEm removido.
        assertThat(modalidadeResposta.get("valorReferencia").isNull()).isTrue();
        // V8: valorAtualizadoEm removido.
    }

    @Test
    void publicacaoComMostrarValoresFalseRetornaModalidadeNaoPublicadaComPrecoPersistido() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Instant dataOriginal = Instant.parse("2026-02-01T10:00:00Z");
        UUID modalidadeId = inserirModalidade(professorId, "Canto", "individual", "Desc",
                new BigDecimal("90.00"), dataOriginal, 50, false);

        Map<String, Object> request = requestValido("slug-nao-publicada-preco", List.of(
                modalidade(modalidadeId, "Canto", "INDIVIDUAL", "Desc", new BigDecimal("90.00"), 50, false)));
        request.put("mostrarValores", false);

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidadeResposta = encontrarModalidade(json(resultado).get("modalidades"), modalidadeId);
        assertThat(modalidadeResposta.get("publicada").asBoolean()).isFalse();
        assertThat(modalidadeResposta.get("valorReferencia").decimalValue()).isEqualByComparingTo("90.00");
        // V8: valorAtualizadoEm removido.

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", modalidadeId);
        assertThat(((BigDecimal) modalidadeDb.get("valor"))).isEqualByComparingTo("90.00");
        // V8: valor_atualizado_em removido.
    }

    private Map<String, Object> requestValido(String slug, List<Map<String, Object>> modalidades) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("slug", slug);
        request.put("titulo", "Título");
        request.put("apresentacao", "Apresentação");
        request.put("whatsappNumero", "11999998888");
        request.put("whatsappMensagem", "Mensagem");
        request.put("mostrarValores", true);
        request.put("emailContato", "contato@exemplo.com");
        request.put("telefoneContato", "11999999999");
        request.put("instagramUrl", "https://instagram.com/exemplo");
        request.put("modalidades", modalidades);
        return request;
    }

    private Map<String, Object> modalidade(UUID id, String nome, String formato, String descricao,
            BigDecimal valor, Integer duracaoMinutos, boolean publicada) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (id != null) {
            m.put("id", id.toString());
        }
        m.put("nome", nome);
        m.put("descricao", descricao);
        m.put("valorReferencia", valor);
        // V8: formatosPublicos (lista) substitui formato.
        String formatoPublico = switch (String.valueOf(formato).toUpperCase()) {
            case "INDIVIDUAL", "PARTICULAR" -> "PARTICULAR";
            case "GRUPO" -> "GRUPO";
            default -> formato == null ? "PARTICULAR" : formato.toUpperCase();
        };
        m.put("formatosPublicos", java.util.List.of(formatoPublico));
        m.put("duracaoMinutos", duracaoMinutos);
        m.put("publicada", publicada);
        return m;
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
        // V8: cat?logo interno + c?pia p?blica (a publica??o trabalha com c?pias).
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, ?, ?, NULL, TRUE)
                """, UUID.randomUUID(), professorId, nome, descricao, duracaoMinutos);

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
                    ps.setBoolean(7, publicada);
                    ps.executeUpdate();
                }
                try (java.sql.PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO perfil_publico_modalidade_formato (modalidade_publica_id, formato_publico) VALUES (?, ?)")) {
                    ps.setObject(1, modalidadePublicaId);
                    String formatoDb = switch (String.valueOf(formato).toUpperCase()) {
                        case "INDIVIDUAL", "PARTICULAR" -> "PARTICULAR";
                        case "GRUPO" -> "GRUPO";
                        default -> String.valueOf(formato).toUpperCase();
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
        // V8: retorna o ID da c?pia p?blica (usado como id no snapshot de publica??o).
        return modalidadePublicaId;
    }

    private JsonNode encontrarModalidade(JsonNode modalidades, UUID id) {
        for (JsonNode modalidade : modalidades) {
            if (id.toString().equals(modalidade.get("id").asText())) {
                return modalidade;
            }
        }
        throw new AssertionError("Modalidade não encontrada: " + id);
    }

    private List<JsonNode> nos(JsonNode array) {
        List<JsonNode> lista = new ArrayList<>();
        array.forEach(lista::add);
        return lista;
    }

    @Test
    void publicacaoComMostrarValoresFalsePreservaValoresPersistidosQuandoEnviadosNoSnapshot() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Instant dataOriginal = Instant.parse("2026-01-15T10:00:00Z");
        UUID modalidadeId = inserirModalidade(professorId, "Violão", "individual", "Desc",
                new BigDecimal("150.00"), dataOriginal, 60, true);
        UUID modalidadeNovaSemValor = inserirModalidade(professorId, "Teoria", "grupo", null,
                null, null, 45, true);

        // Desativa exibição pública mantendo os preços no snapshot (D-015 / D1).
        Map<String, Object> modalidadeOculta = modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc",
                new BigDecimal("150.00"), 60, true);
        Map<String, Object> modalidadeNovaOculta = modalidade(modalidadeNovaSemValor, "Teoria", "GRUPO", null, null, 45, true);
        Map<String, Object> requestOcultar = requestValido("slug-ocultar-valores", List.of(modalidadeOculta, modalidadeNovaOculta));
        requestOcultar.put("mostrarValores", false);

        MvcResult resultadoOcultar = postJson(CAMINHO, requestOcultar, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode bodyOcultar = json(resultadoOcultar);
        JsonNode modalidadeResposta = encontrarModalidade(bodyOcultar.get("modalidades"), modalidadeId);
        assertThat(bodyOcultar.get("mostrarValores").asBoolean()).isFalse();
        assertThat(modalidadeResposta.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", modalidadeId);
        assertThat(((BigDecimal) modalidadeDb.get("valor"))).isEqualByComparingTo("150.00");
        // V8: valor_atualizado_em removido.

        // GET administrativo retorna valores persistidos independentemente de mostrarValores (D-015).
        JsonNode getBody = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn());
        JsonNode modalidadeGet = encontrarModalidade(getBody.get("modalidades"), modalidadeId);
        assertThat(modalidadeGet.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        // Reativa exibição sem recadastrar preços.
        Map<String, Object> modalidadeReativar = modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc",
                new BigDecimal("150.00"), 60, true);
        Map<String, Object> modalidadeNovaReativar = modalidade(modalidadeNovaSemValor, "Teoria", "GRUPO", null, null, 45, true);
        Map<String, Object> requestReativar = requestValido("slug-reativar-valores", List.of(modalidadeReativar, modalidadeNovaReativar));
        requestReativar.put("mostrarValores", true);

        MvcResult resultadoReativar = postJson(CAMINHO, requestReativar, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidadeReativada = encontrarModalidade(json(resultadoReativar).get("modalidades"), modalidadeId);
        assertThat(modalidadeReativada.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.
    }

    @Test
    void d1CicloCompletoPreservaPrecosOcultaNoPublicoEReativa() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());
        Instant dataOriginal = Instant.parse("2026-01-15T10:00:00Z");
        UUID modalidadeId = inserirModalidade(professorId, "Violão", "individual", "Desc",
                new BigDecimal("150.00"), dataOriginal, 60, true);

        // 1) Publicar com preços e mostrarValores=true.
        Map<String, Object> requestVisivel = requestValido("slug-d1-ciclo", List.of(
                modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc", new BigDecimal("150.00"), 60, true)));
        requestVisivel.put("mostrarValores", true);
        postJson(CAMINHO, requestVisivel, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        // 2) Perfil administrativo confirma preços persistidos.
        JsonNode adminAposVisivel = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn());
        JsonNode modAdminVisivel = encontrarModalidade(adminAposVisivel.get("modalidades"), modalidadeId);
        assertThat(adminAposVisivel.get("mostrarValores").asBoolean()).isTrue();
        assertThat(modAdminVisivel.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        // 3) Desativar mostrarValores e publicar novamente, mantendo os preços no snapshot.
        Map<String, Object> requestOculto = requestValido("slug-d1-ciclo", List.of(
                modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc", new BigDecimal("150.00"), 60, true)));
        requestOculto.put("mostrarValores", false);
        MvcResult resultadoOculto = postJson(CAMINHO, requestOculto, conta.csrf(), conta.sessao())
                .andExpect(status().isOk()).andReturn();
        JsonNode bodyOculto = json(resultadoOculto);
        assertThat(bodyOculto.get("mostrarValores").asBoolean()).isFalse();
        JsonNode modOculto = encontrarModalidade(bodyOculto.get("modalidades"), modalidadeId);
        assertThat(modOculto.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        // 4) Consultar novamente perfil administrativo: preços continuam persistidos.
        JsonNode adminAposOcultar = json(getJson("/api/v1/publico/perfil", conta.sessao()).andExpect(status().isOk()).andReturn());
        JsonNode modAdminOculto = encontrarModalidade(adminAposOcultar.get("modalidades"), modalidadeId);
        assertThat(adminAposOcultar.get("mostrarValores").asBoolean()).isFalse();
        assertThat(modAdminOculto.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        // 5) Página pública retorna valor e valorAtualizadoEm nulos enquanto flag desativada.
        JsonNode publicoOculto = json(getJson("/api/v1/publico/slug-d1-ciclo", null).andExpect(status().isOk()).andReturn());
        JsonNode modPublicoOculto = encontrarModalidade(publicoOculto.get("modalidades"), modalidadeId);
        assertThat(publicoOculto.get("mostrarValores").asBoolean()).isFalse();
        assertThat(modPublicoOculto.get("valorReferencia").isNull()).isTrue();
        // V8: valorAtualizadoEm removido.

        // 6) Reativar mostrarValores sem recadastrar os preços.
        Map<String, Object> requestReativar = requestValido("slug-d1-ciclo", List.of(
                modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc", new BigDecimal("150.00"), 60, true)));
        requestReativar.put("mostrarValores", true);
        postJson(CAMINHO, requestReativar, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        // 7) Página pública volta a exibir os preços anteriormente cadastrados.
        JsonNode publicoReativado = json(getJson("/api/v1/publico/slug-d1-ciclo", null).andExpect(status().isOk()).andReturn());
        JsonNode modPublicoReativado = encontrarModalidade(publicoReativado.get("modalidades"), modalidadeId);
        assertThat(publicoReativado.get("mostrarValores").asBoolean()).isTrue();
        assertThat(modPublicoReativado.get("valorReferencia").decimalValue()).isEqualByComparingTo("150.00");
        // V8: valorAtualizadoEm removido.

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", modalidadeId);
        assertThat(((BigDecimal) modalidadeDb.get("valor"))).isEqualByComparingTo("150.00");
        // V8: valor_atualizado_em removido.
    }

    @Test
    void publicacaoComMostrarValoresTruePermiteRemoverPreco() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        UUID modalidadeId = inserirModalidade(professorId, "Violão", "individual", "Desc",
                new BigDecimal("150.00"), Instant.parse("2026-01-15T10:00:00Z"), 60, true);

        Map<String, Object> request = requestValido("slug-remover-preco", List.of(
                modalidade(modalidadeId, "Violão", "INDIVIDUAL", "Desc", null, 60, true)));
        request.put("mostrarValores", true);

        postJson(CAMINHO, request, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", modalidadeId);
        assertThat(modalidadeDb.get("valor")).isNull();
        // V8: valor_atualizado_em removido.
    }

    @Test
    void publicacaoComMostrarValoresFalseModalidadeNovaSemValorPermaneceSemData() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> nova = modalidade(null, "Nova", "INDIVIDUAL", null, null, 30, true);
        Map<String, Object> request = requestValido("slug-nova-sem-valor-oculto", List.of(nova));
        request.put("mostrarValores", false);

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andReturn();

        JsonNode modalidadeResposta = json(resultado).get("modalidades").get(0);
        assertThat(modalidadeResposta.get("valorReferencia").isNull()).isTrue();
        // V8: valorAtualizadoEm removido.

        UUID id = UUID.fromString(modalidadeResposta.get("id").asText());
        Map<String, Object> modalidadeDb = jdbcTemplate.queryForMap(
                "SELECT valor_referencia AS valor FROM perfil_publico_modalidade WHERE id_modalidade_publica = ?", id);
        assertThat(modalidadeDb.get("valor")).isNull();
        // V8: valor_atualizado_em removido.
    }

    @Test
    void publicacaoComSlugProprioNaoRetornaConflito() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        String slug = "meu-slug-proprio-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, Object> primeira = requestValido(slug, List.of());
        postJson(CAMINHO, primeira, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> segunda = requestValido(slug, List.of());
        segunda.put("titulo", "Titulo atualizado");
        postJson(CAMINHO, segunda, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        String slugAtual = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId);
        assertThat(slugAtual).isEqualTo(slug);
    }

    @Test
    void publicacaoValidaPrecisaoEEscalaDoValor() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> validoZero = requestValido("slug-valor-zero", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("0"), 30, true)));
        postJson(CAMINHO, validoZero, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> validoPositivo = requestValido("slug-valor-pos", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("12345678.99"), 30, true)));
        postJson(CAMINHO, validoPositivo, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> validoDuasCasas = requestValido("slug-valor-duas-casas", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("10.50"), 30, true)));
        postJson(CAMINHO, validoDuasCasas, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> validoNull = requestValido("slug-valor-null", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, null, 30, true)));
        postJson(CAMINHO, validoNull, conta.csrf(), conta.sessao()).andExpect(status().isOk());

        Map<String, Object> tresCasas = requestValido("slug-valor-tres-casas", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("10.999"), 30, true)));
        postJson(CAMINHO, tresCasas, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> precisaoExcedida = requestValido("slug-valor-precisao", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("123456789.00"), 30, true)));
        postJson(CAMINHO, precisaoExcedida, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());

        Map<String, Object> negativo = requestValido("slug-valor-negativo", List.of(
                modalidade(null, "M", "INDIVIDUAL", null, new BigDecimal("-1.00"), 30, true)));
        postJson(CAMINHO, negativo, conta.csrf(), conta.sessao()).andExpect(status().isBadRequest());
    }

    @Test
    void publicacaoRejeitaSlugReservadoPerfil() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = requestValido("perfil", List.of());

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("slug"))
                .andExpect(jsonPath("$.errors[0].code").value("INVALID_VALUE"));
    }

    @Test
    void publicacaoRejeitaSlugReservadoComEspacosNasExtremidades() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = requestValido(" perfil ", List.of());

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("slug"))
                .andExpect(jsonPath("$.errors[0].code").value("INVALID_VALUE"));
    }

    @Test
    void publicacaoAceitaSlugPerfilComCaixaDiferente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Map<String, Object> request = requestValido("Perfil", List.of());

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("slug").asText()).isEqualTo("Perfil");
        assertThat(body.get("publicado").asBoolean()).isTrue();

        String slugPersistido = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId);
        assertThat(slugPersistido).isEqualTo("Perfil");
    }

    @Test
    void publicacaoAceitaSlugPerfilMaiusculo() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Map<String, Object> request = requestValido("PERFIL", List.of());

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("slug").asText()).isEqualTo("PERFIL");
        assertThat(body.get("publicado").asBoolean()).isTrue();

        String slugPersistido = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId);
        assertThat(slugPersistido).isEqualTo("PERFIL");
    }

    @Test
    void publicacaoRejeitaSlugReservadoIndicadores() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);

        Map<String, Object> request = requestValido("indicadores", List.of());

        postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("slug"))
                .andExpect(jsonPath("$.errors[0].code").value("INVALID_VALUE"));
    }

    @Test
    void publicacaoNaoSobrescreveSlugAnteriorQuandoReservadoIndicadores() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Map<String, Object> valido = requestValido("slug-valido-inicial", List.of());
        postJson(CAMINHO, valido, conta.csrf(), conta.sessao())
                .andExpect(status().isOk());

        Map<String, Object> reservado = requestValido("indicadores", List.of());
        postJson(CAMINHO, reservado, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());

        String slugPersistido = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId);
        assertThat(slugPersistido).isEqualTo("slug-valido-inicial");
    }

    @Test
    void publicacaoAceitaSlugIndicadoresComCaixaDiferente() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID professorId = idProfessorPorEmail(conta.email());

        Map<String, Object> request = requestValido("Indicadores", List.of());

        MvcResult resultado = postJson(CAMINHO, request, conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andReturn();

        JsonNode body = json(resultado);
        assertThat(body.get("slug").asText()).isEqualTo("Indicadores");
        assertThat(body.get("publicado").asBoolean()).isTrue();

        String slugPersistido = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId);
        assertThat(slugPersistido).isEqualTo("Indicadores");
    }
}
