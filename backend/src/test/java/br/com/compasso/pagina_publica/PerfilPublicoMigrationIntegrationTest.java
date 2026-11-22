package br.com.compasso.pagina_publica;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

import br.com.compasso.support.AbstractApiIntegrationTest;

class PerfilPublicoMigrationIntegrationTest extends AbstractApiIntegrationTest {

    private static final String MIGRATION_V6 = "db/migration/V6__backfill_public_profiles_for_existing_professors.sql";

    @Test
    void migrationCriaPerfilInicialParaProfessorSemPerfil() throws Exception {
        UUID professorId = inserirProfessorSemPerfil("Professor Sem Perfil", "11111111000191");

        executarMigrationV6();

        Map<String, Object> perfil = jdbcTemplate.queryForMap(
                "SELECT professor_id, slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, "
                        + "mostrar_valores, publicado, publicado_em "
                        + "FROM perfil_publico WHERE professor_id = ?",
                professorId);

        assertThat(perfil.get("professor_id")).isEqualTo(professorId);
        assertThat((String) perfil.get("slug")).isNotBlank();
        assertThat((String) perfil.get("slug")).matches("[a-z0-9]+(?:-[a-z0-9]+)*");
        assertThat(perfil.get("titulo")).isNull();
        assertThat(perfil.get("apresentacao")).isNull();
        assertThat(perfil.get("whatsapp_numero")).isNull();
        assertThat(perfil.get("whatsapp_mensagem")).isNull();
        assertThat(perfil.get("mostrar_valores")).isEqualTo(false);
        assertThat(perfil.get("publicado")).isEqualTo(false);
        assertThat(perfil.get("publicado_em")).isNull();
    }

    @Test
    void migrationPreservaPerfilExistente() throws Exception {
        Csrf csrf = csrf();
        String email = emailUnico();
        String cnpj = cnpjUnico();
        registrar(email, SENHA_PADRAO, cnpj, csrf);

        UUID professorId = jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, email);

        Map<String, Object> antes = jdbcTemplate.queryForMap(
                "SELECT id_perfil, slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, "
                        + "mostrar_valores, publicado, publicado_em, criado_em, atualizado_em "
                        + "FROM perfil_publico WHERE professor_id = ?",
                professorId);

        executarMigrationV6();

        Map<String, Object> depois = jdbcTemplate.queryForMap(
                "SELECT id_perfil, slug, titulo, apresentacao, whatsapp_numero, whatsapp_mensagem, "
                        + "mostrar_valores, publicado, publicado_em, criado_em, atualizado_em "
                        + "FROM perfil_publico WHERE professor_id = ?",
                professorId);

        assertThat(depois).isEqualTo(antes);
    }

    @Test
    void migrationNaoCriaDuplicidadesQuandoExecutadaNovamente() throws Exception {
        UUID professorId = inserirProfessorSemPerfil("Professor Duplicidade", "22222222000191");

        executarMigrationV6();
        executarMigrationV6();

        Integer total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
        assertThat(total).isEqualTo(1);
    }

    @Test
    void migrationGeraSlugsUnicosParaProfessoresComMesmoNome() throws Exception {
        UUID professorId1 = inserirProfessorSemPerfil("Nome Igual", "33333333000191");
        UUID professorId2 = inserirProfessorSemPerfil("Nome Igual", "44444444000191");

        executarMigrationV6();

        String slug1 = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId1);
        String slug2 = jdbcTemplate.queryForObject(
                "SELECT slug FROM perfil_publico WHERE professor_id = ?", String.class, professorId2);

        assertThat(slug1).isNotBlank();
        assertThat(slug2).isNotBlank();
        assertThat(slug1).isNotEqualTo(slug2);

        Integer slugsDuplicados = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM (
                    SELECT slug FROM perfil_publico GROUP BY slug HAVING COUNT(*) > 1
                ) duplicados
                """, Integer.class);
        assertThat(slugsDuplicados).isZero();
    }

    private void executarMigrationV6() throws IOException {
        try (var inputStream = new ClassPathResource(MIGRATION_V6).getInputStream()) {
            String sql = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
            jdbcTemplate.execute(sql);
        }
    }

    private UUID inserirProfessorSemPerfil(String nome, String cnpj) {
        UUID usuarioId = UUID.randomUUID();
        UUID professorId = UUID.randomUUID();
        String email = "sem-perfil-" + usuarioId + "@exemplo.test";

        jdbcTemplate.update("""
                INSERT INTO usuario (id_usuario, email, senha_hash, ativo, criado_em, atualizado_em)
                VALUES (?, ?, '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi4a4f6fP1fQyqY8r3r3r3r3r3r3r3r', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, usuarioId, email);

        jdbcTemplate.update("""
                INSERT INTO professor (id_professor, id_usuario, nome, razao_social, cnpj, criado_em, atualizado_em)
                VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, professorId, usuarioId, nome, nome + " ME", cnpj);

        Integer totalPerfis = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM perfil_publico WHERE professor_id = ?", Integer.class, professorId);
        assertThat(totalPerfis).isZero();
        return professorId;
    }
}
