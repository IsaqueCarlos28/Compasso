package br.com.compasso.financeiro;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

class FinanceiroResumoApiTest extends AbstractApiIntegrationTest {

    private static final ZoneId ZONA = ZoneId.of("America/Sao_Paulo");
    private static final String CAMINHO_RESUMO = "/api/v1/cobrancas/resumo";
    private static final String CAMINHO_PLANOS = "/api/v1/alunos/{alunoId}/planos";

    @Autowired
    private MutableClock mutableClock;

    @TestConfiguration
    static class ClockTestConfig {
        @Bean
        @Primary
        MutableClock mutableClock() {
            return new MutableClock();
        }
    }

    static class MutableClock extends Clock {
        private volatile Clock delegate = Clock.fixed(LocalDate.of(2026, 11, 15).atStartOfDay(ZONA).toInstant(), ZONA);

        void fixar(LocalDate data) {
            Instant instante = data.atStartOfDay(ZONA).toInstant();
            delegate = Clock.fixed(instante, ZONA);
        }

        void fixar(Instant instante) {
            delegate = Clock.fixed(instante, ZONA);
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
                public Clock withZone(ZoneId z) {
                    return MutableClock.this.withZone(z);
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

    @BeforeEach
    void fixarDataPadrao() {
        mutableClock.fixar(LocalDate.of(2026, 11, 15));
    }

    @Test
    void operacaoSemSessaoRetorna401() throws Exception {
        getJson(CAMINHO_RESUMO + "?mes=2026-11", null)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(header().exists("X-Request-Id"));
    }

    @Test
    void mesInvalidoRetorna400() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson(CAMINHO_RESUMO + "?mes=2026/11", conta.sessao())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        getJson(CAMINHO_RESUMO, conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void resumoMensalAplicaRegrasDeRecebimentoDistribuicaoECanceladas() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlano(conta, alunoId, modalidadeId);

        // Recebida no mes selecionado (conta no totalRecebido); vencimento em outro mes nao entra na distribuicao de 2026-11.
        // Ciclo 2026-10-10: periodo 2026-10-10..2026-11-09, venc 2026-10-10.
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 10, 10), LocalDate.of(2026, 10, 10), LocalDate.of(2026, 11, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 11, 5), "PIX");

        // Vencida em 2026-11 e paga em 2026-12: nao entra no totalRecebido de 2026-11, entra na distribuicao de 2026-11 como PAGO.
        // Ciclo 2026-11-10: periodo 2026-11-10..2026-12-09, venc 2026-11-10.
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 10), LocalDate.of(2026, 12, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 12, 2), "DINHEIRO");

        // Paga fora do mes selecionado e com vencimento fora do mes selecionado: nao afeta 2026-11.
        // Ciclo 2026-09-10.
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 10), LocalDate.of(2026, 10, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 9, 15), "PIX");

        // Pendente vencida no mes selecionado (em atraso em 2026-11-15; venc 2026-11-11).
        UUID plano2 = inserirPlanoEncerrado(professorId, alunoId, new BigDecimal("150.00"), LocalDate.of(2026, 1, 11), 11);
        inserirCobranca(professorId, alunoId, plano2, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 11), LocalDate.of(2026, 11, 11), LocalDate.of(2026, 12, 10),
                CobrancaStatus.PENDENTE, null, null);

        // Pendente nao vencida no mes selecionado (venc 2026-11-20, hoje 2026-11-15).
        UUID plano3 = inserirPlanoEncerrado(professorId, alunoId, new BigDecimal("150.00"), LocalDate.of(2026, 1, 20), 20);
        inserirCobranca(professorId, alunoId, plano3, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 20), LocalDate.of(2026, 11, 20), LocalDate.of(2026, 12, 19),
                CobrancaStatus.PENDENTE, null, null);

        // Cancelada no mes selecionado: excluida de totalRecebido e distribuicao.
        UUID plano4 = inserirPlanoEncerrado(professorId, alunoId, new BigDecimal("150.00"), LocalDate.of(2026, 1, 15), 15);
        inserirCobranca(professorId, alunoId, plano4, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 15), LocalDate.of(2026, 11, 15), LocalDate.of(2026, 12, 14),
                CobrancaStatus.CANCELADO, null, null);

        // Mais um pago no mes selecionado (soma e quantidade). Vencimento em 2026-11.
        UUID plano5 = inserirPlanoEncerrado(professorId, alunoId, new BigDecimal("150.00"), LocalDate.of(2026, 1, 5), 5);
        inserirCobranca(professorId, alunoId, plano5, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 5), LocalDate.of(2026, 11, 5), LocalDate.of(2026, 12, 4),
                CobrancaStatus.PAGO, LocalDate.of(2026, 11, 6), "PIX");

        getJson(CAMINHO_RESUMO + "?mes=2026-11", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.mes").value("2026-11"))
                .andExpect(jsonPath("$.totalRecebido").value(closeTo(300.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.quantidade").value(2))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.valorTotal").value(closeTo(300.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(1));
    }

    @Test
    void mesSemMovimentacaoRetornaZeros() throws Exception {
        ContaTeste conta = contaComAceite();

        getJson(CAMINHO_RESUMO + "?mes=2026-03", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-03"))
                .andExpect(jsonPath("$.totalRecebido").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.valorTotal").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.valorTotal").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(0));
    }

    @Test
    void indicadorAtrasoIncluiCobrancasDeOutrosMesesESegueDataAtual() throws Exception {
        mutableClock.fixar(LocalDate.of(2026, 11, 15));
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlano(conta, alunoId, modalidadeId);

        // Atrasada no mes selecionado (ciclo 2026-11-10, venc 2026-11-10).
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 10), LocalDate.of(2026, 12, 9),
                CobrancaStatus.PENDENTE, null, null);
        // Atrasada em outro mes - deve contar no indicador global, mas nao na distribuicao de 2026-11 (ciclo 2026-10-10).
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 10, 10), LocalDate.of(2026, 10, 10), LocalDate.of(2026, 11, 9),
                CobrancaStatus.PENDENTE, null, null);
        // Pendente ainda nao vencida (ciclo 2026-12-10, venc 2026-12-10).
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 10), LocalDate.of(2027, 1, 9),
                CobrancaStatus.PENDENTE, null, null);
        // Cancelada nao conta como atraso (ciclo 2026-09-10).
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 10), LocalDate.of(2026, 10, 9),
                CobrancaStatus.CANCELADO, null, null);

        getJson(CAMINHO_RESUMO + "?mes=2026-11", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(2));

        // Mudanca de situacao conforme a data atual: ao avancar o relogio, cobranca antes pendente torna-se atrasada.
        mutableClock.fixar(LocalDate.of(2026, 12, 11));
        getJson(CAMINHO_RESUMO + "?mes=2026-11", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(1))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(3));
    }

    @Test
    void resumoRespeitaIsolamentoEntreProfessores() throws Exception {
        ContaTeste contaA = contaComAceite();
        JsonNode alunoA = criarAluno(contaA, alunoAdulto("Ana Souza"));
        UUID professorA = professorIdDaConta(contaA);
        UUID alunoAId = UUID.fromString(alunoA.get("id").asText());
        UUID modalidadeA = criarModalidade(professorA, "Modalidade A");
        UUID planoA = criarPlano(contaA, alunoAId, modalidadeA);
        inserirCobranca(professorA, alunoAId, planoA, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 10), LocalDate.of(2026, 12, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 11, 11), "PIX");

        ContaTeste contaB = contaComAceite();
        JsonNode alunoB = criarAluno(contaB, alunoAdulto("Bruno Lima"));
        UUID professorB = professorIdDaConta(contaB);
        UUID alunoBId = UUID.fromString(alunoB.get("id").asText());
        UUID modalidadeB = criarModalidade(professorB, "Modalidade B");
        UUID planoB = criarPlano(contaB, alunoBId, modalidadeB);
        inserirCobranca(professorB, alunoBId, planoB, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 10), LocalDate.of(2026, 12, 9),
                CobrancaStatus.PENDENTE, null, null);

        getJson(CAMINHO_RESUMO + "?mes=2026-11", contaA.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRecebido").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.pago.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(0))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(0));

        getJson(CAMINHO_RESUMO + "?mes=2026-11", contaB.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRecebido").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(1));
    }

    @Test
    void mesComVencimentosSemPagamentosRetornaTotalRecebidoZero() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade");
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = criarPlano(conta, alunoId, modalidadeId);

        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 10), LocalDate.of(2026, 11, 10), LocalDate.of(2026, 12, 9),
                CobrancaStatus.PENDENTE, null, null);

        getJson(CAMINHO_RESUMO + "?mes=2026-11", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRecebido").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(closeTo(150.00, 0.001)));
    }

    @Test
    void cobrancaNoDiaDoVencimentoNaoEstaAtrasadaNaFronteiraDeFusoHorario() throws Exception {
        // 2026-11-15T02:30:00Z = 2026-11-14 23:30:00 em America/Sao_Paulo; portanto "hoje" em SP ainda é 2026-11-14.
        mutableClock.fixar(Instant.parse("2026-11-15T02:30:00Z"));

        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = inserirPlanoEncerrado(professorId, alunoId, new BigDecimal("150.00"), LocalDate.of(2026, 1, 14), 14);

        // Vencimento 2026-11-14: no instante informado ainda é o próprio dia em SP, então não deve ser EM_ATRASO.
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 11, 14), LocalDate.of(2026, 11, 14), LocalDate.of(2026, 12, 13),
                CobrancaStatus.PENDENTE, null, null);

        getJson(CAMINHO_RESUMO + "?mes=2026-11", conta.sessao())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.quantidade").value(1))
                .andExpect(jsonPath("$.distribuicaoVencimento.pendente.valorTotal").value(closeTo(150.00, 0.001)))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.quantidade").value(0))
                .andExpect(jsonPath("$.distribuicaoVencimento.emAtraso.valorTotal").value(org.hamcrest.Matchers.anyOf(org.hamcrest.Matchers.equalTo(0), closeTo(0.0, 0.001))))
                .andExpect(jsonPath("$.quantidadeCobrancasEmAtraso").value(0));
    }

    private UUID criarPlano(ContaTeste conta, UUID alunoId, UUID modalidadeId) throws Exception {
        MvcResult criado = postJson(CAMINHO_PLANOS.replace("{alunoId}", alunoId.toString()), planoMensal(modalidadeId), conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(json(criado).get("id").asText());
    }

    private UUID inserirPlanoEncerrado(UUID professorId, UUID alunoId, BigDecimal valor, LocalDate inicioEm, int diaVencimento) {
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, 'Modalidade Encerrada', NULL, 60, NULL, TRUE)
                """, modalidadeId, professorId);
        return jdbcTemplate.queryForObject("""
                INSERT INTO plano_pagamento
                    (id_plano, professor_id, aluno_id, modalidade_id, duracao_minutos, frequencia_cobranca, valor, inicio_em, dia_vencimento, encerrado_em)
                VALUES (?, ?, ?, ?, 60, 'mensal', ?, ?, ?, ?)
                RETURNING id_plano
                """, UUID.class,
                UUID.randomUUID(), professorId, alunoId, modalidadeId, valor, inicioEm, diaVencimento, inicioEm);
    }

    private UUID inserirCobranca(UUID professorId,
            UUID alunoId,
            UUID planoId,
            BigDecimal valor,
            LocalDate vencimentoEm,
            LocalDate periodoInicio,
            LocalDate periodoFim,
            CobrancaStatus status,
            LocalDate dataPagamento,
            String formaPagamento) {

        return jdbcTemplate.queryForObject("""
                INSERT INTO pagamento
                    (id_pagamento, professor_id, aluno_id, plano_id, valor, vencimento_em,
                     periodo_inicio, periodo_fim, status, data_pagamento, forma_pagamento)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id_pagamento
                """, UUID.class,
                UUID.randomUUID(), professorId, alunoId, planoId, valor, vencimentoEm,
                periodoInicio, periodoFim, status.valorBanco(), dataPagamento, formaPagamento);
    }

    private UUID criarModalidade(UUID professorId, String nome) {
        UUID modalidadeId = UUID.randomUUID();
        jdbcTemplate.update("""
                INSERT INTO modalidade_aula
                    (id_modalidade, professor_id, nome, descricao, duracao_minutos, frequencia_cobranca_padrao, ativa)
                VALUES (?, ?, ?, NULL, 60, NULL, TRUE)
                """, modalidadeId, professorId, nome);
        return modalidadeId;
    }

    private Map<String, Object> planoMensal(UUID modalidadeId) {
        Map<String, Object> plano = new java.util.LinkedHashMap<>();
        plano.put("modalidadeId", modalidadeId.toString());
        plano.put("frequenciaCobranca", "MENSAL");
        plano.put("valor", new BigDecimal("150.00"));
        plano.put("duracaoMinutos", 60);
        plano.put("inicioEm", "2026-01-10");
        plano.put("diaVencimento", 10);
        plano.put("prazoVencimentoDias", null);
        return plano;
    }

    private Map<String, Object> alunoAdulto(String nome) {
        Map<String, Object> aluno = new java.util.LinkedHashMap<>();
        aluno.put("nome", nome);
        aluno.put("telefone", "(11) 91234-5678");
        aluno.put("dataNascimento", "2000-01-01");
        return aluno;
    }

    private JsonNode criarAluno(ContaTeste conta, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return json(resultado);
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }

    private UUID professorIdDaConta(ContaTeste conta) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, conta.email());
    }
}
