package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import tools.jackson.databind.JsonNode;

/**
 * Garante no banco a regra "toda aula tem início e fim": a coluna é NOT NULL,
 * inserções diretas com fim_em nulo falham e aulas válidas continuam
 * persistindo e sendo lidas pela API.
 */
class AulaFimEmIntegrityTest extends AbstractAgendaIntegrationTest {

    @Test
    void schemaExigeFimEmNaoNulo() {
        String anulavel = jdbcTemplate.queryForObject("""
                SELECT is_nullable
                  FROM information_schema.columns
                 WHERE table_schema = 'public'
                   AND table_name = 'aula'
                   AND column_name = 'fim_em'
                """, String.class);

        assertThat(anulavel).isEqualTo("NO");
    }

    @Test
    void bancoRejeitaAulaComFimEmNulo() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Aluno sem fim");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3,
                new BigDecimal("50.00"));
        OffsetDateTime inicio = OffsetDateTime.parse("2026-02-10T10:00:00-03:00");

        assertThatThrownBy(() -> jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, plano_id, inicio_em, fim_em, status)
                VALUES (?, ?, ?, ?, ?, ?, NULL, 'agendada')
                """, UUID.randomUUID(), professorId, alunoId, modalidadeId, planoId, inicio))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("fim_em");
    }

    @Test
    void aulaValidaPersisteELeComFimEmNaResposta() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, "Aluno com fim");
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Piano");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2026-01-01", 3,
                new BigDecimal("50.00"));

        JsonNode criacao = criarAula(conta, aulaRequest(alunoId, planoId,
                "2026-02-10T10:00:00-03:00", "2026-02-10T11:00:00-03:00"));
        String aulaId = criacao.get("aulas").get(0).get("id").asText();

        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM aula WHERE id_aula = ? AND fim_em IS NOT NULL",
                Integer.class, UUID.fromString(aulaId))).isEqualTo(1);

        getJson("/api/v1/aulas/" + aulaId, conta.sessao())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$.fimEm").value(org.hamcrest.Matchers.notNullValue()));
    }
}
