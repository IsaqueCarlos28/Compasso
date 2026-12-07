package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import br.com.compasso.support.AbstractApiIntegrationTest;
import jakarta.servlet.http.Cookie;
import tools.jackson.databind.JsonNode;

/**
 * Base dos testes da Agenda: reaproveita a infraestrutura de API com PostgreSQL
 * real e adiciona relógio controlável, criação de modalidade e consultas
 * financeiras auxiliares.
 */
@Import(AbstractAgendaIntegrationTest.ClockTestConfig.class)
abstract class AbstractAgendaIntegrationTest extends AbstractApiIntegrationTest {

    protected static final ZoneId ZONA = ZoneId.of("America/Sao_Paulo");
    protected static final MediaType MERGE_PATCH = MediaType.valueOf("application/merge-patch+json");

    @Autowired
    protected MutableClock clock;

    @TestConfiguration
    static class ClockTestConfig {

        @Bean
        @Primary
        MutableClock mutableClock() {
            return new MutableClock();
        }
    }

    static class MutableClock extends Clock {

        private volatile Clock delegate = Clock.system(ZONA);

        void fixar(Instant instante) {
            delegate = Clock.fixed(instante, ZONA);
        }

        void fixar(LocalDate data) {
            fixar(data.atStartOfDay(ZONA).toInstant());
        }

        void fixar(String instanteIso) {
            fixar(Instant.parse(instanteIso));
        }

        void avancar(Duration duracao) {
            fixar(delegate.instant().plus(duracao));
        }

        void reset() {
            delegate = Clock.system(ZONA);
        }

        @Override
        public ZoneId getZone() {
            return delegate.getZone();
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return new Clock() {
                @Override
                public ZoneId getZone() {
                    return zone;
                }

                @Override
                public Clock withZone(ZoneId outro) {
                    return MutableClock.this.withZone(outro);
                }

                @Override
                public Instant instant() {
                    return MutableClock.this.delegate.instant();
                }
            };
        }

        @Override
        public Instant instant() {
            return delegate.instant();
        }
    }

    protected ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }

    protected JsonNode criarAluno(ContaTeste conta, String nome) throws Exception {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11988887777");
        corpo.put("dataNascimento", "1990-05-10");
        corpo.put("email", "aluno+" + UUID.randomUUID() + "@exemplo.test");
        corpo.put("observacoes", "Obs");
        corpo.put("responsavelLegal", null);

        MvcResult resultado = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
                .andReturn();
        return json(resultado);
    }

    protected UUID professorIdDaConta(ContaTeste conta) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, conta.email());
    }

    protected UUID criarModalidade(UUID professorId, String nome) {
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, NULL, TRUE)
                """, modalidadeId, professorId, nome);
        return modalidadeId;
    }

    protected UUID criarPlanoPorAula(ContaTeste conta, UUID alunoId, UUID modalidadeId, String inicioEm, int prazoDias,
            BigDecimal valor) throws Exception {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "POR_AULA");
        plano.put("valor", valor);
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", inicioEm);
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", prazoDias);

        return criarPlano(conta, alunoId, plano);
    }

    protected UUID criarPlanoMensal(ContaTeste conta, UUID alunoId, UUID modalidadeId, String inicioEm, int diaVencimento,
            BigDecimal valor) throws Exception {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "MENSAL");
        plano.put("valor", valor);
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", inicioEm);
        plano.put("diaVencimento", diaVencimento);
        plano.put("prazoVencimentoDias", null);

        return criarPlano(conta, alunoId, plano);
    }

    private UUID criarPlano(ContaTeste conta, UUID alunoId, Map<String, Object> plano) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos/" + alunoId + "/planos", plano,
                conta.csrf(), conta.sessao())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
                .andReturn();
        return UUID.fromString(json(resultado).get("id").asText());
    }

    protected Map<String, Object> aulaRequest(UUID alunoId, UUID planoId, String inicioEm, String fimEm) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("alunoId", alunoId.toString());
        corpo.put("planoId", planoId.toString());
        corpo.put("inicioEm", inicioEm);
        corpo.put("fimEm", fimEm);
        corpo.put("observacoes", null);
        return corpo;
    }

    protected Map<String, Object> aulaRequest(UUID alunoId, UUID planoId, String inicioEm, String fimEm,
            LocalDate repetirAte) {
        Map<String, Object> corpo = aulaRequest(alunoId, planoId, inicioEm, fimEm);
        corpo.put("repetirSemanalmente", Map.of("ate", repetirAte.toString()));
        return corpo;
    }

    protected JsonNode criarAula(ContaTeste conta, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson("/api/v1/aulas", corpo, conta.csrf(), conta.sessao())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isCreated())
                .andReturn();
        return json(resultado);
    }

    protected ResultActions patchMerge(String caminho, Map<String, Object> corpo, ContaTeste conta) throws Exception {
        return patchJson(caminho, corpo, conta.csrf(), conta.sessao(), MERGE_PATCH);
    }

    protected ResultActions patchJson(String caminho, Map<String, Object> corpo, Csrf csrf,
            MockHttpSession sessao, MediaType contentType) throws Exception {
        MockHttpServletRequestBuilder requisicao = patch(caminho)
                .contentType(contentType)
                .content(objectMapper.writeValueAsString(corpo))
                .cookie(new Cookie("XSRF-TOKEN", csrf.token()))
                .header("X-XSRF-TOKEN", csrf.token());

        if (sessao != null) {
            requisicao.session(sessao);
        }

        return mockMvc.perform(requisicao);
    }

    protected ResultActions postSemCorpo(String caminho, Csrf csrf, MockHttpSession sessao) throws Exception {
        MockHttpServletRequestBuilder requisicao = post(caminho)
                .cookie(new Cookie("XSRF-TOKEN", csrf.token()))
                .header("X-XSRF-TOKEN", csrf.token());

        if (sessao != null) {
            requisicao.session(sessao);
        }

        return mockMvc.perform(requisicao);
    }

    protected void baixarCobranca(ContaTeste conta, UUID cobrancaId, LocalDate recebidoEm) throws Exception {
        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa",
                Map.of("recebidoEm", recebidoEm.toString(), "formaPagamento", "PIX"),
                conta.csrf(), conta.sessao())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk());
    }

    protected Optional<CobrancaAula> cobrancaDaAula(UUID aulaId) {
        List<CobrancaAula> linhas = jdbcTemplate.query("""
                SELECT id_pagamento, status, valor, vencimento_em, periodo_inicio, periodo_fim
                  FROM pagamento
                 WHERE aula_id = ?
                """, (rs, numero) -> new CobrancaAula(
                        rs.getObject("id_pagamento", UUID.class),
                        rs.getString("status"),
                        rs.getBigDecimal("valor"),
                        rs.getObject("vencimento_em", LocalDate.class),
                        rs.getObject("periodo_inicio", LocalDate.class),
                        rs.getObject("periodo_fim", LocalDate.class)),
                aulaId);
        return linhas.stream().findFirst();
    }

    protected long contarAulas(UUID professorId) {
        return jdbcTemplate.queryForObject("SELECT COUNT(*) FROM aula WHERE professor_id = ?",
                Long.class, professorId);
    }

    protected long contarCobrancas(UUID professorId) {
        return jdbcTemplate.queryForObject("SELECT COUNT(*) FROM pagamento WHERE professor_id = ?",
                Long.class, professorId);
    }

    protected String statusAulaNoBanco(UUID aulaId) {
        return jdbcTemplate.queryForObject("SELECT status FROM aula WHERE id_aula = ?",
                String.class, aulaId);
    }

    protected static String emSaoPaulo(LocalDate data, int hora, int minuto) {
        return ZonedDateTime.of(data.atTime(hora, minuto), ZONA).toOffsetDateTime().toString();
    }

    protected static Instant instanteEmSaoPaulo(LocalDate data, int hora, int minuto) {
        return ZonedDateTime.of(data.atTime(hora, minuto), ZONA).toInstant();
    }

    protected void resetarRelogio() {
        clock.reset();
    }

    protected record CobrancaAula(
            UUID id,
            String status,
            BigDecimal valor,
            LocalDate vencimentoEm,
            LocalDate periodoInicio,
            LocalDate periodoFim) {
    }

    protected void assertSemCobrancaDaAula(UUID aulaId) {
        assertThat(cobrancaDaAula(aulaId)).as("cobrança vinculada à aula").isEmpty();
    }
}
