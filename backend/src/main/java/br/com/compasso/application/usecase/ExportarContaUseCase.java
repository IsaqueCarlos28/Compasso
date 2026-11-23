package br.com.compasso.application.usecase;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.aluno.dto.AlunoExportacaoDados;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.application.dto.ExportacaoContaArquivo;
import br.com.compasso.application.exportacao.ExportacaoContaCsvSerializer;
import br.com.compasso.financeiro.dto.CobrancaExportacaoDados;
import br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.professor.dto.ProfessorExportacaoDados;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.usuario.service.AutenticacaoService;
import br.com.compasso.usuario.service.UsuarioService;

/**
 * Coordena a exportação de conta RF44. Toda a coleta e serialização ocorre na mesma
 * transação read-only REPEATABLE_READ para garantir snapshot consistente.
 */
@Service
public class ExportarContaUseCase {

    private final AutenticacaoService autenticacaoService;
    private final UsuarioService usuarioService;
    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final FinanceiroService financeiroService;
    private final ExportacaoContaCsvSerializer serializer;
    private final Clock clock;

    public ExportarContaUseCase(AutenticacaoService autenticacaoService,
            UsuarioService usuarioService,
            ProfessorService professorService,
            AlunoService alunoService,
            FinanceiroService financeiroService,
            ExportacaoContaCsvSerializer serializer,
            Clock clock) {
        this.autenticacaoService = autenticacaoService;
        this.usuarioService = usuarioService;
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.financeiroService = financeiroService;
        this.serializer = serializer;
        this.clock = clock;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public ExportacaoContaArquivo exportar(UUID usuarioId, String senha) {
        if (!autenticacaoService.confirmarSenha(usuarioId, senha)) {
            throw Exceptions.acessoNegado(ErrorCodes.FORBIDDEN, "Senha inválida.");
        }

        ProfessorExportacaoDados professor = professorService.obterDadosExportacaoPorUsuarioId(usuarioId);
        String emailAcesso = usuarioService.obterEmailPorId(usuarioId);
        List<AlunoExportacaoDados> alunos = alunoService.listarDadosExportacaoPorProfessorId(professor.id());
        List<PlanoPagamentoExportacaoDados> planos = financeiroService.listarPlanosParaExportacao(professor.id());
        List<CobrancaExportacaoDados> cobrancas = financeiroService.listarCobrancasParaExportacao(professor.id());

        return serializer.serializar(professor, emailAcesso, alunos, planos, cobrancas, clock.instant());
    }
}
