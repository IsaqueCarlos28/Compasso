package br.com.compasso.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.locks.LockSupport;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import br.com.compasso.agenda.dto.AulaCreateRequest;
import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.pagina_publica.service.ModalidadeAulaService;
import br.com.compasso.pagina_publica.service.ModalidadeGestaoService;
import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.ErrorCodes;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import tools.jackson.databind.JsonNode;

/**
 * Comprova, com PostgreSQL real e transações independentes, que a validação
 * pessimista de {@code modalidade_aula} usada na criação de aula e a
 * desativação da modalidade não se intercalam.
 *
 * <p>Os testes de fluxo completo usam os serviços reais. Além deles, um teste
 * isola o lock da modalidade: a ordem global dos locks é conta → aluno → plano →
 * modalidade, portanto criação e desativação completas disputam primeiro a linha
 * de {@code usuario}. Para provar especificamente o lock de {@code modalidade_aula},
 * esse teste mantém aberta uma transação que chama o mesmo método de escrita que
 * a criação utiliza ({@code exigirAtivaDoProfessorParaEscrita}) e observa a
 * desativação real bloqueada na mesma tabela.</p>
 */
class ModalidadeConcorrenciaIntegrationTest extends AbstractAgendaIntegrationTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);
    private static final Duration INTERVALO_CONSULTA_LOCK = Duration.ofMillis(25);

    @Autowired
    private AgendaService agendaService;

    @Autowired
    private ModalidadeAulaService modalidadeAulaService;

    @Autowired
    private ModalidadeGestaoService modalidadeGestaoService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Cenário A: a criação adquire os locks primeiro, conclui e só então a
     * desativação concorrente avança. A aula e a cobrança são persistidas e a
     * modalidade termina inativa.
     */
    @Test
    void criacaoConcluiAntesDaDesativacaoQuandoObtemOsLocksPrimeiro() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID usuarioId = usuarioIdDaConta(conta);
        UUID professorId = professorIdDaConta(conta);
        JsonNode aluno = criarAluno(conta, "Concorrência A");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Modalidade A");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2027-01-01", 3,
                new BigDecimal("80.00"));

        assertThat(contarAulas(professorId)).isZero();
        assertThat(contarCobrancas(professorId)).isZero();

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch criacaoPreparada = new CountDownLatch(1);
        CountDownLatch liberarCriacao = new CountDownLatch(1);
        CountDownLatch desativacaoIniciada = new CountDownLatch(1);
        AtomicInteger pidCriacao = new AtomicInteger();
        AtomicInteger pidDesativacao = new AtomicInteger();
        AtomicReference<Throwable> erroCriacao = new AtomicReference<>();
        AtomicReference<Throwable> erroDesativacao = new AtomicReference<>();
        Future<?> futuraCriacao = null;
        Future<?> futuraDesativacao = null;

        try {
            futuraCriacao = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidCriacao.set(pidAtual());
                        agendaService.criar(usuarioId, requisicaoAula(alunoId, planoId,
                                "2027-02-10T10:00:00-03:00", "2027-02-10T11:00:00-03:00"));
                        criacaoPreparada.countDown();
                        aguardarOuFalhar(liberarCriacao, "liberação da criação");
                    });
                } catch (Throwable falha) {
                    erroCriacao.set(falha);
                }
            });

            aguardar(criacaoPreparada, "preparação da criação");
            assertThat(erroCriacao.get()).as("falha inesperada na criação").isNull();
            assertQueTransacaoMantemLockNaTabela(pidCriacao.get(), "modalidade_aula");
            // A aula ainda não foi confirmada para uma conexão independente.
            assertThat(contarAulas(professorId)).as("aula não confirmada antes do commit").isZero();
            assertThat(contarCobrancas(professorId)).isZero();

            futuraDesativacao = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidDesativacao.set(pidAtual());
                        desativacaoIniciada.countDown();
                        modalidadeGestaoService.desativar(usuarioId, modalidadeId);
                    });
                } catch (Throwable falha) {
                    erroDesativacao.set(falha);
                }
            });

            aguardar(desativacaoIniciada, "início da desativação");
            assertThat(pidCriacao.get()).as("transações em conexões distintas")
                    .isNotEqualTo(pidDesativacao.get());
            assertThat(futuraDesativacao.isDone())
                    .as("desativação não pode concluir enquanto a criação mantém os locks")
                    .isFalse();
            aguardarBloqueio(pidDesativacao.get(), pidCriacao.get(), "usuario");
            assertQueTransacaoMantemLockNaTabela(pidCriacao.get(), "modalidade_aula");

            liberarCriacao.countDown();
            futuraCriacao.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);
            futuraDesativacao.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);

            assertThat(erroCriacao.get()).as("falha na criação").isNull();
            assertThat(erroDesativacao.get()).as("falha na desativação").isNull();
            assertThat(contarAulas(professorId)).isEqualTo(1);
            assertThat(contarCobrancas(professorId)).isEqualTo(1);
            assertThat(modalidadeAtiva(modalidadeId)).isFalse();

            UUID aulaId = jdbcTemplate.queryForObject(
                    "SELECT id_aula FROM aula WHERE professor_id = ?", UUID.class, professorId);
            Map<String, Object> vinculos = jdbcTemplate.queryForMap("""
                    SELECT professor_id, aluno_id, modalidade_id, plano_id
                      FROM aula
                     WHERE id_aula = ?
                    """, aulaId);
            assertThat(vinculos.get("professor_id")).isEqualTo(professorId);
            assertThat(vinculos.get("aluno_id")).isEqualTo(alunoId);
            assertThat(vinculos.get("modalidade_id")).isEqualTo(modalidadeId);
            assertThat(vinculos.get("plano_id")).isEqualTo(planoId);
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM pagamento WHERE aula_id = ?", Long.class, aulaId)).isEqualTo(1);
        } finally {
            liberarCriacao.countDown();
            desativacaoIniciada.countDown();
            criacaoPreparada.countDown();
            encerrar(executor, futuraCriacao, futuraDesativacao);
        }
    }

    /**
     * Cenário B: a desativação altera a modalidade e mantém a transação aberta.
     * A criação concorrente aguarda o lock, recebe 409 após o commit e não deixa
     * aula nem cobrança novas; os registros anteriores permanecem intactos.
     */
    @Test
    void criacaoFalhaComConflitoQuandoDesativacaoConfirmaPrimeiro() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID usuarioId = usuarioIdDaConta(conta);
        UUID professorId = professorIdDaConta(conta);
        JsonNode aluno = criarAluno(conta, "Concorrência B");
        UUID alunoId = UUID.fromString(aluno.get("id").asText());
        UUID modalidadeId = criarModalidade(professorId, "Modalidade B");
        UUID planoId = criarPlanoPorAula(conta, alunoId, modalidadeId, "2027-01-01", 3,
                new BigDecimal("80.00"));

        JsonNode criacaoAnterior = criarAula(conta, aulaRequest(alunoId, planoId,
                "2027-02-10T10:00:00-03:00", "2027-02-10T11:00:00-03:00"));
        UUID aulaAnteriorId = UUID.fromString(criacaoAnterior.get("aulas").get(0).get("id").asText());
        long aulasAntes = contarAulas(professorId);
        long cobrancasAntes = contarCobrancas(professorId);
        assertThat(aulasAntes).isEqualTo(1);
        assertThat(cobrancasAntes).isEqualTo(1);

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch desativacaoPreparada = new CountDownLatch(1);
        CountDownLatch liberarDesativacao = new CountDownLatch(1);
        CountDownLatch criacaoIniciada = new CountDownLatch(1);
        AtomicInteger pidCriacao = new AtomicInteger();
        AtomicInteger pidDesativacao = new AtomicInteger();
        AtomicReference<Throwable> erroCriacao = new AtomicReference<>();
        AtomicReference<Throwable> erroDesativacao = new AtomicReference<>();
        Future<?> futuraDesativacao = null;
        Future<?> futuraCriacao = null;

        try {
            futuraDesativacao = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidDesativacao.set(pidAtual());
                        modalidadeGestaoService.desativar(usuarioId, modalidadeId);
                        entityManager.flush();
                        desativacaoPreparada.countDown();
                        aguardarOuFalhar(liberarDesativacao, "liberação da desativação");
                    });
                } catch (Throwable falha) {
                    erroDesativacao.set(falha);
                }
            });

            aguardar(desativacaoPreparada, "alteração da desativação antes do commit");
            assertThat(erroDesativacao.get()).as("falha inesperada na desativação").isNull();
            assertQueTransacaoMantemLockNaTabela(pidDesativacao.get(), "modalidade_aula");
            // A alteração existe apenas na transação; outra conexão ainda lê ativa.
            assertThat(modalidadeAtiva(modalidadeId)).as("alteração não confirmada").isTrue();

            futuraCriacao = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidCriacao.set(pidAtual());
                        criacaoIniciada.countDown();
                        agendaService.criar(usuarioId, requisicaoAula(alunoId, planoId,
                                "2027-02-17T10:00:00-03:00", "2027-02-17T11:00:00-03:00"));
                    });
                } catch (Throwable falha) {
                    erroCriacao.set(falha);
                }
            });

            aguardar(criacaoIniciada, "início da criação concorrente");
            assertThat(pidCriacao.get()).as("transações em conexões distintas")
                    .isNotEqualTo(pidDesativacao.get());
            aguardarBloqueio(pidCriacao.get(), pidDesativacao.get(), "usuario");
            assertThat(futuraCriacao.isDone())
                    .as("criação não pode concluir enquanto a desativação mantém o lock")
                    .isFalse();
            assertQueTransacaoMantemLockNaTabela(pidDesativacao.get(), "modalidade_aula");

            liberarDesativacao.countDown();
            futuraDesativacao.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);
            futuraCriacao.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);

            assertThat(erroDesativacao.get()).as("falha na desativação").isNull();
            Throwable falhaCriacao = erroCriacao.get();
            assertThat(falhaCriacao).as("criação deve ser rejeitada após a desativação")
                    .isInstanceOf(ApiException.class);
            ApiException conflito = (ApiException) falhaCriacao;
            assertThat(conflito.status()).isEqualTo(HttpStatus.CONFLICT);
            assertThat(conflito.code()).isEqualTo(ErrorCodes.CONFLICT);
            assertThat(conflito.getMessage()).contains("inativa");

            assertThat(modalidadeAtiva(modalidadeId)).isFalse();
            assertThat(contarAulas(professorId)).isEqualTo(aulasAntes);
            assertThat(contarCobrancas(professorId)).isEqualTo(cobrancasAntes);
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT status FROM aula WHERE id_aula = ?", String.class, aulaAnteriorId))
                    .isEqualTo("agendada");
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT modalidade_id FROM aula WHERE id_aula = ?", UUID.class, aulaAnteriorId))
                    .isEqualTo(modalidadeId);
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM pagamento WHERE aula_id = ?", Long.class, aulaAnteriorId))
                    .isEqualTo(1);
        } finally {
            liberarDesativacao.countDown();
            criacaoIniciada.countDown();
            desativacaoPreparada.countDown();
            encerrar(executor, futuraDesativacao, futuraCriacao);
        }
    }

    /**
     * Isola o lock da modalidade da serialização pela conta: mantém aberta uma
     * transação que executa exatamente {@code exigirAtivaDoProfessorParaEscrita}
     * (o método chamado pela criação de aula e pela criação de contratação) e
     * inicia a desativação real. A sessão da desativação precisa chegar ao
     * {@code SELECT ... FOR UPDATE} de {@code modalidade_aula} e aguardar.
     */
    @Test
    void validacaoDeEscritaDaModalidadeBloqueiaDesativacaoConcorrente() throws Exception {
        ContaTeste conta = contaComAceite();
        UUID usuarioId = usuarioIdDaConta(conta);
        UUID professorId = professorIdDaConta(conta);
        UUID modalidadeId = criarModalidade(professorId, "Modalidade C");

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch lockAdquirido = new CountDownLatch(1);
        CountDownLatch liberarLock = new CountDownLatch(1);
        CountDownLatch desativacaoIniciada = new CountDownLatch(1);
        AtomicInteger pidValidador = new AtomicInteger();
        AtomicInteger pidDesativacao = new AtomicInteger();
        AtomicReference<Throwable> erroValidador = new AtomicReference<>();
        AtomicReference<Throwable> erroDesativacao = new AtomicReference<>();
        Future<?> futuraValidador = null;
        Future<?> futuraDesativacao = null;

        try {
            futuraValidador = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidValidador.set(pidAtual());
                        modalidadeAulaService.exigirAtivaDoProfessorParaEscrita(modalidadeId, professorId);
                        lockAdquirido.countDown();
                        aguardarOuFalhar(liberarLock, "liberação do lock da modalidade");
                    });
                } catch (Throwable falha) {
                    erroValidador.set(falha);
                }
            });

            aguardar(lockAdquirido, "aquisição do lock da modalidade");
            assertThat(erroValidador.get()).as("falha inesperada na validação").isNull();
            assertQueTransacaoMantemLockNaTabela(pidValidador.get(), "modalidade_aula");

            futuraDesativacao = executor.submit(() -> {
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        pidDesativacao.set(pidAtual());
                        desativacaoIniciada.countDown();
                        modalidadeGestaoService.desativar(usuarioId, modalidadeId);
                    });
                } catch (Throwable falha) {
                    erroDesativacao.set(falha);
                }
            });

            aguardar(desativacaoIniciada, "início da desativação");
            assertThat(pidValidador.get()).as("transações em conexões distintas")
                    .isNotEqualTo(pidDesativacao.get());
            aguardarBloqueio(pidDesativacao.get(), pidValidador.get(), "modalidade_aula");
            assertThat(futuraDesativacao.isDone())
                    .as("desativação não pode concluir enquanto o lock da modalidade está retido")
                    .isFalse();
            assertThat(modalidadeAtiva(modalidadeId)).as("desativação ainda não confirmada").isTrue();

            liberarLock.countDown();
            futuraValidador.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);
            futuraDesativacao.get(TIMEOUT.toSeconds(), TimeUnit.SECONDS);

            assertThat(erroValidador.get()).as("falha na validação").isNull();
            assertThat(erroDesativacao.get()).as("falha na desativação").isNull();
            assertThat(modalidadeAtiva(modalidadeId)).isFalse();
        } finally {
            liberarLock.countDown();
            desativacaoIniciada.countDown();
            lockAdquirido.countDown();
            encerrar(executor, futuraValidador, futuraDesativacao);
        }
    }

    private AulaCreateRequest requisicaoAula(UUID alunoId, UUID planoId, String inicioEm, String fimEm) {
        return new AulaCreateRequest(alunoId, planoId, OffsetDateTime.parse(inicioEm),
                OffsetDateTime.parse(fimEm), null, null);
    }

    private UUID usuarioIdDaConta(ContaTeste conta) {
        return jdbcTemplate.queryForObject(
                "SELECT id_usuario FROM usuario WHERE email = ?", UUID.class, conta.email());
    }

    private boolean modalidadeAtiva(UUID modalidadeId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT ativa FROM modalidade_aula WHERE id_modalidade = ?", Boolean.class, modalidadeId));
    }

    /** PID da conexão vinculada à transação corrente da thread. */
    private int pidAtual() {
        Object pid = entityManager.createNativeQuery("SELECT pg_backend_pid()").getSingleResult();
        return ((Number) pid).intValue();
    }

    private void assertQueTransacaoMantemLockNaTabela(int pid, String tabela) {
        Long locks = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                  FROM pg_locks l
                  JOIN pg_class c ON c.oid = l.relation
                 WHERE l.pid = ?
                   AND l.granted
                   AND c.relname = ?
                """, Long.class, pid, tabela);
        assertThat(locks)
                .as("locks concedidos da transação %d na tabela %s", pid, tabela)
                .isPositive();
    }

    /**
     * Aguarda a sessão indicada ficar bloqueada por {@code pidBloqueador}, com
     * um lock não concedido e executando SQL da tabela informada. A leitura de
     * {@code pg_stat_activity}/{@code pg_locks} usa uma conexão independente.
     */
    private void aguardarBloqueio(int pidOperacao, int pidBloqueador, String tabela) {
        Instant limite = Instant.now().plus(TIMEOUT);
        Map<String, Object> ultima = null;

        while (Instant.now().isBefore(limite)) {
            ultima = jdbcTemplate.queryForMap("""
                    SELECT a.pid,
                           a.state,
                           a.wait_event_type,
                           a.wait_event,
                           a.query,
                           (CAST(? AS int) = ANY(pg_blocking_pids(a.pid))) AS bloqueado_pelo_esperado,
                           (SELECT COUNT(*) FROM pg_locks l WHERE l.pid = a.pid AND NOT l.granted)
                               AS locks_nao_concedidos
                      FROM pg_stat_activity a
                     WHERE a.pid = ?
                    """, pidBloqueador, pidOperacao);

            boolean bloqueadoPeloEsperado = Boolean.TRUE.equals(ultima.get("bloqueado_pelo_esperado"));
            boolean aguardandoLock = "Lock".equals(ultima.get("wait_event_type"));
            boolean temLockNaoConcedido = ((Number) ultima.get("locks_nao_concedidos")).longValue() > 0;
            String sql = ultima.get("query") == null ? "" : ultima.get("query").toString().toLowerCase(Locale.ROOT);

            if (bloqueadoPeloEsperado && aguardandoLock && temLockNaoConcedido
                    && sql.contains(tabela.toLowerCase(Locale.ROOT))) {
                return;
            }

            LockSupport.parkNanos(INTERVALO_CONSULTA_LOCK.toNanos());
        }

        throw new AssertionError("A operação pid=" + pidOperacao + " não ficou aguardando o lock de pid="
                + pidBloqueador + " na tabela " + tabela + ". Última observação: " + ultima);
    }

    private void aguardar(CountDownLatch latch, String descricao) throws InterruptedException {
        if (!latch.await(TIMEOUT.toSeconds(), TimeUnit.SECONDS)) {
            throw new AssertionError("Timeout aguardando " + descricao + ".");
        }
    }

    private void aguardarOuFalhar(CountDownLatch latch, String descricao) {
        try {
            if (!latch.await(TIMEOUT.toSeconds(), TimeUnit.SECONDS)) {
                throw new IllegalStateException("Timeout aguardando " + descricao + ".");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrompido aguardando " + descricao + ".", e);
        }
    }

    private void encerrar(ExecutorService executor, Future<?>... futures) {
        if (executor == null) {
            return;
        }
        for (Future<?> future : futures) {
            if (future == null) {
                continue;
            }
            try {
                future.get(5, TimeUnit.SECONDS);
            } catch (Exception ignored) {
                // Limpeza best-effort: a falha original já é verificada pelo teste.
            }
        }
        executor.shutdownNow();
        try {
            if (!executor.awaitTermination(5, TimeUnit.SECONDS)) {
                executor.shutdownNow();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            executor.shutdownNow();
        }
    }
}
