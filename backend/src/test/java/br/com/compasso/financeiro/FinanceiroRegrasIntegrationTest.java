package br.com.compasso.financeiro;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MvcResult;

import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.financeiro.service.GeracaoCobrancaService;
import br.com.compasso.support.AbstractApiIntegrationTest;
import tools.jackson.databind.JsonNode;

@Import(FinanceiroRegrasIntegrationTest.ClockTestConfig.class)
class FinanceiroRegrasIntegrationTest extends AbstractApiIntegrationTest {

    private static final ZoneId ZONA = ZoneId.of("America/Sao_Paulo");

    @Autowired
    private GeracaoCobrancaService geracaoCobrancaService;

    @Autowired
    private PlanoPagamentoRepository planoRepository;

    @Autowired
    private CobrancaRepository cobrancaRepository;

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
        private volatile Clock delegate = Clock.system(ZONA);

        void fixar(LocalDate data) {
            Instant instante = data.atStartOfDay(ZONA).toInstant();
            delegate = Clock.fixed(instante, ZONA);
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

    @Test
    void exportacaoCsvSegueContratoAprovado() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, alunoAdulto("Jose, \"da Silva\""));
        JsonNode plano = criarPlano(conta, aluno, planoMensal());

        UUID professorId = professorIdDaConta(conta);
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID planoId = UUID.fromString(plano.get("id").asText());

        // Ciclos válidos para plano inicio 2026-01-10, diaVencimento 10
        UUID pagaNoMes = inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 2, 5), "PIX", "=HYPERLINK(\"x\")");
        // Vencida em fevereiro (ciclo 10/02-09/03), recebida em fevereiro => deve entrar em fevereiro
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 2, 10), LocalDate.of(2026, 2, 10), LocalDate.of(2026, 3, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 2, 20), "Dinheiro", "Descricao, com virgula");
        // Paga em março => fora do mês (ciclo 10/03-09/04)
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 3, 10), LocalDate.of(2026, 3, 10), LocalDate.of(2026, 4, 9),
                CobrancaStatus.PAGO, LocalDate.of(2026, 3, 1), "PIX", "Fora");
        // Não paga => fora
        inserirCobranca(professorId, alunoId, planoId, new BigDecimal("150.00"),
                LocalDate.of(2026, 4, 10), LocalDate.of(2026, 4, 10), LocalDate.of(2026, 5, 9),
                CobrancaStatus.PENDENTE, null, null, null);

        MvcResult resultado = postJson("/api/v1/cobrancas/exportacao",
                Map.of("mes", "2026-02", "senha", SENHA_PADRAO), conta.csrf(), conta.sessao())
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("cobrancas-2026-02.csv")))
                .andReturn();

        byte[] bytes = resultado.getResponse().getContentAsByteArray();
        assertThat(bytes[0]).isEqualTo((byte) 0xEF);
        assertThat(bytes[1]).isEqualTo((byte) 0xBB);
        assertThat(bytes[2]).isEqualTo((byte) 0xBF);
        String csv = new String(bytes, StandardCharsets.UTF_8);
        assertThat(csv).startsWith("\uFEFFAluno,Valor,Vencimento,Recebimento,Período inicial,Período final,Forma de pagamento,Descrição\r\n");
        assertThat(csv).contains("\r\n");
        long linhasDados = csv.lines().count() - 1;
        assertThat(linhasDados).isEqualTo(2);
        assertThat(csv).contains("\"Jose, \"\"da Silva\"\"\"");
        assertThat(csv).contains("150.00");
        assertThat(csv).contains("2026-02-05");
        assertThat(csv).contains("'=HYPERLINK");
        assertThat(csv).doesNotContain(alunoId.toString());
        assertThat(csv).doesNotContain(planoId.toString());
        assertThat(csv).doesNotContain(pagaNoMes.toString());

        // Senha inválida
        postJson("/api/v1/cobrancas/exportacao", Map.of("mes", "2026-02", "senha", "errada"), conta.csrf(), conta.sessao())
                .andExpect(status().isForbidden());

        // Isolamento entre professores
        ContaTeste outro = contaComAceite();
        postJson("/api/v1/cobrancas/exportacao", Map.of("mes", "2026-02", "senha", SENHA_PADRAO), outro.csrf(), outro.sessao())
                .andExpect(status().isOk())
                .andExpect(result -> {
                    String outroCsv = result.getResponse().getContentAsString(StandardCharsets.UTF_8);
                    assertThat(outroCsv).doesNotContain("Jose");
                });
    }

    @Test
    void planoPorAulaValidaPrazoNaCriacao() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        String caminho = "/api/v1/alunos/" + aluno.get("id").asText() + "/planos";

        // zero aceito
        Map<String, Object> zero = planoPorAula();
        zero.put("prazoVencimentoDias", 0);
        postJson(caminho, zero, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.prazoVencimentoDias").value(0));

        // novo aluno para negativo/ausente
        JsonNode aluno2 = criarAluno(conta, alunoAdulto("Beto"));
        String caminho2 = "/api/v1/alunos/" + aluno2.get("id").asText() + "/planos";
        Map<String, Object> negativo = planoPorAula();
        negativo.put("prazoVencimentoDias", -1);
        postJson(caminho2, negativo, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());

        Map<String, Object> ausente = planoPorAula();
        ausente.put("prazoVencimentoDias", null);
        postJson(caminho2, ausente, conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
    }

    @Test
    void baixaRejeitaDataFutura() throws Exception {
        ContaTeste conta = contaComAceite();
        JsonNode aluno = criarAluno(conta, alunoAdulto("Ana Souza"));
        JsonNode plano = criarPlano(conta, aluno, planoMensal());
        UUID professorId = professorIdDaConta(conta);
        UUID cobrancaId = inserirCobranca(professorId, UUID.fromString(aluno.get("id").asText()),
                UUID.fromString(plano.get("id").asText()), new BigDecimal("150.00"),
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 2, 9),
                CobrancaStatus.PENDENTE, null, null, null);

        LocalDate hoje = LocalDate.now(ZONA);
        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa",
                Map.of("recebidoEm", hoje.plusDays(1).toString()), conta.csrf(), conta.sessao())
                .andExpect(status().isBadRequest());
        postJson("/api/v1/cobrancas/" + cobrancaId + "/baixa",
                Map.of("recebidoEm", hoje.toString()), conta.csrf(), conta.sessao())
                .andExpect(status().isOk());
    }

    @Test
    void geracaoMensalAncoraEmDiaOriginalERecuperaCiclos() {
        try {
            // Plano iniciado no dia 31; dia de vencimento deve ser 1-28 (regra), mas a ancoragem do ciclo usa inicioEm.
            ContaTesteDados dados = criarContaAlunoPlanoMensal(LocalDate.of(2026, 1, 31), 28, new BigDecimal("100.00"));
            fixarClock(LocalDate.of(2026, 5, 15));

            geracaoCobrancaService.gerarCobrancasMensais();

            List<Cobranca> cobrancas = cobrancaRepository.findByProfessorId(dados.professorId)
                    .stream().sorted(Comparator.comparing(Cobranca::getPeriodoInicio)).toList();
            assertThat(cobrancas).extracting(Cobranca::getPeriodoInicio)
                    .containsExactly(
                            LocalDate.of(2026, 1, 31),
                            LocalDate.of(2026, 2, 28),
                            LocalDate.of(2026, 3, 31),
                            LocalDate.of(2026, 4, 30));
            assertThat(cobrancas).extracting(Cobranca::getPeriodoFim)
                    .containsExactly(
                            LocalDate.of(2026, 2, 27),
                            LocalDate.of(2026, 3, 30),
                            LocalDate.of(2026, 4, 29),
                            LocalDate.of(2026, 5, 30));

            // idempotência
            geracaoCobrancaService.gerarCobrancasMensais();
            assertThat(cobrancaRepository.findByProfessorId(dados.professorId)).hasSize(4);
        } finally {
            mutableClock.reset();
        }
    }

    @Test
    void geracaoMensalNaoGeraCicloFuturo() {
        try {
            ContaTesteDados dados = criarContaAlunoPlanoMensal(LocalDate.of(2026, 5, 10), 10, new BigDecimal("100.00"));
            fixarClock(LocalDate.of(2026, 5, 9));
            geracaoCobrancaService.gerarCobrancasMensais();
            assertThat(cobrancaRepository.findByProfessorId(dados.professorId)).isEmpty();

            fixarClock(LocalDate.of(2026, 5, 10));
            geracaoCobrancaService.gerarCobrancasMensais();
            assertThat(cobrancaRepository.findByProfessorId(dados.professorId)).hasSize(1);
            assertThat(cobrancaRepository.findByProfessorId(dados.professorId).get(0).getPeriodoInicio())
                    .isEqualTo(LocalDate.of(2026, 5, 10));
        } finally {
            mutableClock.reset();
        }
    }

    @Test
    void geracaoPorAulaPermiteAulasDiferentesNoMesmoDiaEImpedeDuplicidade() {
        ContaTesteDados dados = criarContaAlunoPlanoPorAula(LocalDate.of(2026, 1, 1), 0, new BigDecimal("80.00"));
        UUID aula1 = inserirAula(dados.professorId, dados.alunoId, LocalDate.of(2026, 2, 10));
        UUID aula2 = inserirAula(dados.professorId, dados.alunoId, LocalDate.of(2026, 2, 10));

        geracaoCobrancaService.gerarCobrancaPorAula(dados.professorId, dados.alunoId, aula1, LocalDate.of(2026, 2, 10));
        geracaoCobrancaService.gerarCobrancaPorAula(dados.professorId, dados.alunoId, aula2, LocalDate.of(2026, 2, 10));
        geracaoCobrancaService.gerarCobrancaPorAula(dados.professorId, dados.alunoId, aula1, LocalDate.of(2026, 2, 10));

        List<Cobranca> cobrancas = cobrancaRepository.findByProfessorId(dados.professorId);
        assertThat(cobrancas).hasSize(2);
        assertThat(cobrancas).extracting(Cobranca::getAulaId)
                .containsExactlyInAnyOrder(aula1, aula2);
        assertThat(cobrancas).allMatch(c -> c.getPeriodoInicio().equals(LocalDate.of(2026, 2, 10)));
    }

    @Test
    void geracaoPorAulaNaoDuplicaEmChamadasConcorrentes() throws Exception {
        ContaTesteDados dados = criarContaAlunoPlanoPorAula(LocalDate.of(2026, 1, 1), 2, new BigDecimal("80.00"));
        UUID aula = inserirAula(dados.professorId, dados.alunoId, LocalDate.of(2026, 2, 10));
        LocalDate data = LocalDate.of(2026, 2, 10);

        executarConcorrente(2, () -> {
            geracaoCobrancaService.gerarCobrancaPorAula(dados.professorId, dados.alunoId, aula, data);
            return null;
        });

        assertThat(cobrancaRepository.findByProfessorId(dados.professorId)).hasSize(1);
    }

    @Test
    void geracaoMensalNaoDuplicaEmExecucoesConcorrentes() throws Exception {
        try {
            ContaTesteDados dados = criarContaAlunoPlanoMensal(LocalDate.of(2026, 1, 10), 10, new BigDecimal("100.00"));
            fixarClock(LocalDate.of(2026, 3, 15));

            executarConcorrente(2, () -> {
                geracaoCobrancaService.gerarCobrancasMensais();
                return null;
            });

            assertThat(cobrancaRepository.findByProfessorId(dados.professorId)).hasSize(3);
        } finally {
            mutableClock.reset();
        }
    }

    // --- helpers ---

    private void fixarClock(LocalDate hojeSaoPaulo) {
        mutableClock.fixar(hojeSaoPaulo);
    }

    private ContaTesteDados criarContaAlunoPlanoMensal(LocalDate inicio, int diaVencimento, BigDecimal valor) {
        return criarContaAlunoPlano(PeriodicidadePlano.MENSAL, inicio, diaVencimento, null, valor);
    }

    private ContaTesteDados criarContaAlunoPlanoPorAula(LocalDate inicio, Integer prazo, BigDecimal valor) {
        return criarContaAlunoPlano(PeriodicidadePlano.POR_AULA, inicio, null, prazo, valor);
    }

    private ContaTesteDados criarContaAlunoPlano(PeriodicidadePlano periodicidade, LocalDate inicio, Integer diaVencimento,
            Integer prazo, BigDecimal valor) {
        try {
            ContaTeste conta = contaComAceite();
            JsonNode aluno = criarAluno(conta, alunoAdulto("Aluno " + UUID.randomUUID()));
            UUID professorId = professorIdDaConta(conta);
            UUID alunoId = UUID.fromString(aluno.get("id").asText());
            PlanoPagamento plano = new PlanoPagamento(professorId, alunoId, periodicidade, valor, inicio, diaVencimento, prazo);
            plano = planoRepository.save(plano);
            return new ContaTesteDados(conta, professorId, alunoId, plano.getId());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private JsonNode criarPlano(ContaTeste conta, JsonNode aluno, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos/" + aluno.get("id").asText() + "/planos", corpo,
                conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return json(resultado);
    }

    private UUID inserirCobranca(UUID professorId, UUID alunoId, UUID planoId, BigDecimal valor,
            LocalDate vencimentoEm, LocalDate periodoInicio, LocalDate periodoFim,
            CobrancaStatus status, LocalDate dataPagamento, String formaPagamento, String descricao) {
        return jdbcTemplate.queryForObject("""
                INSERT INTO pagamento
                    (id_pagamento, professor_id, aluno_id, plano_id, valor, vencimento_em,
                     periodo_inicio, periodo_fim, status, data_pagamento, forma_pagamento, descricao)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id_pagamento
                """, UUID.class,
                UUID.randomUUID(), professorId, alunoId, planoId, valor, vencimentoEm,
                periodoInicio, periodoFim, status.valorBanco(), dataPagamento, formaPagamento, descricao);
    }

    private UUID inserirAula(UUID professorId, UUID alunoId, LocalDate dataLocal) {
        UUID aulaId = UUID.randomUUID();
        OffsetDateTime inicio = dataLocal.atTime(10, 0).atZone(ZONA).toOffsetDateTime();
        OffsetDateTime fim = dataLocal.atTime(11, 0).atZone(ZONA).toOffsetDateTime();
        jdbcTemplate.update("""
                INSERT INTO aula (id_aula, professor_id, aluno_id, modalidade_id, inicio_em, fim_em, status)
                VALUES (?, ?, ?, NULL, ?, ?, 'agendada')
                """, aulaId, professorId, alunoId, inicio, fim);
        return aulaId;
    }

    private Map<String, Object> planoMensal() {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("periodicidade", "MENSAL");
        plano.put("valor", new BigDecimal("150.00"));
        plano.put("inicioEm", "2026-01-10");
        plano.put("diaVencimento", 10);
        plano.put("prazoVencimentoDias", null);
        return plano;
    }

    private Map<String, Object> planoPorAula() {
        Map<String, Object> plano = new LinkedHashMap<>();
        plano.put("periodicidade", "POR_AULA");
        plano.put("valor", new BigDecimal("80.00"));
        plano.put("inicioEm", "2026-01-12");
        plano.put("diaVencimento", null);
        plano.put("prazoVencimentoDias", 7);
        return plano;
    }

    private Map<String, Object> alunoAdulto(String nome) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("nome", nome);
        corpo.put("telefone", "11988887777");
        corpo.put("dataNascimento", "1990-05-10");
        corpo.put("email", "ana+" + UUID.randomUUID() + "@exemplo.test");
        corpo.put("observacoes", "Obs");
        corpo.put("responsavelLegal", null);
        return corpo;
    }

    private JsonNode criarAluno(ContaTeste conta, Map<String, Object> corpo) throws Exception {
        MvcResult resultado = postJson("/api/v1/alunos", corpo, conta.csrf(), conta.sessao())
                .andExpect(status().isCreated())
                .andReturn();
        return json(resultado);
    }

    private UUID professorIdDaConta(ContaTeste conta) {
        return jdbcTemplate.queryForObject("""
                SELECT p.id_professor
                  FROM professor p
                  JOIN usuario u ON u.id_usuario = p.id_usuario
                 WHERE u.email = ?
                """, UUID.class, conta.email());
    }

    private ContaTeste contaComAceite() throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        return conta;
    }

    private void executarConcorrente(int threads, Callable<Void> tarefa) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        try {
            CountDownLatch pronto = new CountDownLatch(threads);
            CountDownLatch iniciar = new CountDownLatch(1);
            List<Future<Void>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                futures.add(executor.submit(() -> {
                    pronto.countDown();
                    iniciar.await(10, TimeUnit.SECONDS);
                    return tarefa.call();
                }));
            }
            assertThat(pronto.await(10, TimeUnit.SECONDS)).isTrue();
            iniciar.countDown();
            for (Future<Void> f : futures) {
                f.get(20, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private record ContaTesteDados(ContaTeste conta, UUID professorId, UUID alunoId, UUID planoId) {}
}
