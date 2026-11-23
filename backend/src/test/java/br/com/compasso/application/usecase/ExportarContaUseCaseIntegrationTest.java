package br.com.compasso.application.usecase;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.sql.Connection;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import br.com.compasso.aluno.dto.AlunoExportacaoDados;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.entity.AlunoId;
import br.com.compasso.aluno.repository.AlunoRepository;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.application.dto.ExportacaoContaArquivo;
import br.com.compasso.financeiro.dto.CobrancaExportacaoDados;
import br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados;
import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.professor.dto.ProfessorExportacaoDados;
import br.com.compasso.professor.repository.ProfessorRepository;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.support.AbstractApiIntegrationTest;
import br.com.compasso.usuario.repository.UsuarioRepository;
import br.com.compasso.usuario.service.UsuarioService;

class ExportarContaUseCaseIntegrationTest extends AbstractApiIntegrationTest {

    @Autowired
    private ExportarContaUseCase useCase;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private PlatformTransactionManager transactionManager;
    @Autowired
    private AlunoRepository alunoRepository;
    @Autowired
    private PlanoPagamentoRepository planoPagamentoRepository;
    @Autowired
    private CobrancaRepository cobrancaRepository;
    @Autowired
    private ProfessorRepository professorRepository;
    @Autowired
    private UsuarioRepository usuarioRepository;

    @MockitoSpyBean
    private AlunoService alunoService;
    @MockitoSpyBean
    private FinanceiroService financeiroService;
    @MockitoSpyBean
    private ProfessorService professorService;
    @MockitoSpyBean
    private UsuarioService usuarioServiceSpy;

    @Test
    void exportacaoExecutaEmTransacaoReadOnlyRepeatableReadComMesmoSnapshot() throws Exception {
        DadosExportacao dados = prepararDados("tx");

        List<TxInfo> txInfos = new ArrayList<>();
        CountDownLatch alunoLido = new CountDownLatch(1);
        CountDownLatch alteracaoCommitada = new CountDownLatch(1);
        AtomicReference<Throwable> erroConcorrente = new AtomicReference<>();

        Mockito.doAnswer(inv -> {
            TxInfo info = capturarTx("professor");
            synchronized (txInfos) { txInfos.add(info); }
            return inv.callRealMethod();
        }).when(professorService).obterDadosExportacaoPorUsuarioId(dados.usuarioId);

        Mockito.doAnswer(inv -> {
            TxInfo info = capturarTx("email");
            synchronized (txInfos) { txInfos.add(info); }
            return inv.callRealMethod();
        }).when(usuarioServiceSpy).obterEmailPorId(dados.usuarioId);

        Mockito.doAnswer(inv -> {
            TxInfo info = capturarTx("alunos");
            synchronized (txInfos) { txInfos.add(info); }
            @SuppressWarnings("unchecked")
            List<AlunoExportacaoDados> resultado = (List<AlunoExportacaoDados>) inv.callRealMethod();
            alunoLido.countDown();
            if (!alteracaoCommitada.await(10, TimeUnit.SECONDS)) {
                throw new AssertionError("Timeout aguardando alteração concorrente");
            }
            return resultado;
        }).when(alunoService).listarDadosExportacaoPorProfessorId(dados.professorId);

        Mockito.doAnswer(inv -> {
            TxInfo info = capturarTx("planos");
            synchronized (txInfos) { txInfos.add(info); }
            return inv.callRealMethod();
        }).when(financeiroService).listarPlanosParaExportacao(dados.professorId);

        Mockito.doAnswer(inv -> {
            TxInfo info = capturarTx("cobrancas");
            synchronized (txInfos) { txInfos.add(info); }
            return inv.callRealMethod();
        }).when(financeiroService).listarCobrancasParaExportacao(dados.professorId);

        Thread concorrente = new Thread(() -> {
            try {
                if (!alunoLido.await(10, TimeUnit.SECONDS)) {
                    erroConcorrente.set(new AssertionError("Timeout aguardando leitura inicial"));
                    return;
                }
                TransactionTemplate tt = new TransactionTemplate(transactionManager);
                tt.executeWithoutResult(status -> {
                    jdbcTemplate.update("UPDATE aluno SET nome = ? WHERE id_aluno = ?",
                            "Nome Alterado Concorrente", dados.alunoId);
                });
            } catch (Throwable t) {
                erroConcorrente.set(t);
            } finally {
                alteracaoCommitada.countDown();
            }
        });
        concorrente.start();

        ExportacaoContaArquivo arquivo = useCase.exportar(dados.usuarioId, SENHA_PADRAO);

        concorrente.join(15000);
        assertThat(erroConcorrente.get()).isNull();

        assertThat(txInfos).hasSize(5);
        for (TxInfo info : txInfos) {
            assertThat(info.ativa).as(info.etapa).isTrue();
            assertThat(info.readOnly).as(info.etapa).isTrue();
            assertThat(info.isolation).as(info.etapa).isEqualTo("repeatable read");
            assertThat(info.transactionReadOnly).as(info.etapa).isEqualTo("on");
        }
        int pid = txInfos.get(0).backendPid;
        assertThat(txInfos).allSatisfy(info -> assertThat(info.backendPid).as(info.etapa).isEqualTo(pid));

        String csv = new String(arquivo.conteudo(), java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).contains("Aluno Original");
        assertThat(csv).doesNotContain("Nome Alterado Concorrente");

        // Exportação não deve alterar dados; e o estado externo alterado continua no banco.
        assertThat(alunoRepository.findById(new AlunoId(dados.alunoId, dados.professorId))).get()
                .extracting(Aluno::getNome).isEqualTo("Nome Alterado Concorrente");
        assertThat(usuarioRepository.findById(dados.usuarioId)).isPresent();
        assertThat(professorRepository.findById(dados.professorId)).isPresent();
        assertThat(planoPagamentoRepository.findById(dados.planoId)).isPresent();
        assertThat(cobrancaRepository.findById(dados.cobrancaId)).isPresent();

        // Nome do arquivo no fuso America/Sao_Paulo é validado em teste unitário do serializer.
        assertThat(arquivo.nomeArquivo()).startsWith("compasso-exportacao-conta-").endsWith(".csv");
    }

    @Test
    void exportacaoNaoMutaEstadoDosRegistros() throws Exception {
        DadosExportacao dados = prepararDados("nomut");

        long alunosAntes = alunoRepository.count();
        long planosAntes = planoPagamentoRepository.count();
        long cobrancasAntes = cobrancaRepository.count();
        String nomeAntes = alunoRepository.findById(new AlunoId(dados.alunoId, dados.professorId)).orElseThrow().getNome();
        CobrancaStatus statusAntes = cobrancaRepository.findById(dados.cobrancaId).orElseThrow().getStatus();

        ExportacaoContaArquivo arquivo = useCase.exportar(dados.usuarioId, SENHA_PADRAO);

        assertThat(new String(arquivo.conteudo(), java.nio.charset.StandardCharsets.UTF_8)).contains("PROFESSOR_CONTA");
        assertThat(alunoRepository.count()).isEqualTo(alunosAntes);
        assertThat(planoPagamentoRepository.count()).isEqualTo(planosAntes);
        assertThat(cobrancaRepository.count()).isEqualTo(cobrancasAntes);
        assertThat(alunoRepository.findById(new AlunoId(dados.alunoId, dados.professorId))).get().extracting(Aluno::getNome).isEqualTo(nomeAntes);
        assertThat(cobrancaRepository.findById(dados.cobrancaId)).get().extracting(Cobranca::getStatus).isEqualTo(statusAntes);
    }

    private TxInfo capturarTx(String etapa) {
        boolean ativa = TransactionSynchronizationManager.isActualTransactionActive();
        boolean readOnly = TransactionSynchronizationManager.isCurrentTransactionReadOnly();
        String isolation = jdbcTemplate.queryForObject("SHOW transaction_isolation", String.class);
        String txReadOnly = jdbcTemplate.queryForObject("SHOW transaction_read_only", String.class);
        Integer pid = jdbcTemplate.queryForObject("SELECT pg_backend_pid()", Integer.class);
        return new TxInfo(etapa, ativa, readOnly, isolation, txReadOnly, pid == null ? -1 : pid);
    }

    private DadosExportacao prepararDados(String sufixo) throws Exception {
        ContaTeste conta = contaAutenticada();
        aceitarDocumentosLegais(conta);
        UUID usuarioId = usuarioRepository.findByEmail(conta.email()).orElseThrow().getId();
        UUID professorId = professorRepository.findByIdUsuario(usuarioId).orElseThrow().getId();

        Aluno aluno = alunoRepository.save(new Aluno(professorId, "Aluno Original", "11999990000",
                LocalDate.of(2000, 1, 1), "aluno@exemplo.test", "obs", null, null, null));
        PlanoPagamento plano = planoPagamentoRepository.save(new PlanoPagamento(professorId, aluno.getId(),
                PeriodicidadePlano.MENSAL, new BigDecimal("150.00"), LocalDate.of(2026, 1, 1), 10, null));
        Cobranca cobranca = cobrancaRepository.save(new Cobranca(professorId, aluno.getId(), plano.getId(), null,
                new BigDecimal("150.00"), LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 1, 31), CobrancaStatus.PENDENTE));

        return new DadosExportacao(usuarioId, professorId, aluno.getId(), plano.getId(), cobranca.getId());
    }

    private record TxInfo(String etapa, boolean ativa, boolean readOnly, String isolation,
            String transactionReadOnly, int backendPid) {
    }

    private record DadosExportacao(UUID usuarioId, UUID professorId, UUID alunoId, UUID planoId, UUID cobrancaId) {
    }
}
