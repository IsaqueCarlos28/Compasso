package br.com.compasso.application.usecase;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import br.com.compasso.aluno.dto.AlunoAnonimizacaoRequest;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.pagina_publica.service.AnalyticsService;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.email.EmailMessage;
import br.com.compasso.shared.email.EmailSender;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.usuario.entity.Usuario;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import br.com.compasso.usuario.service.AutenticacaoService;
import br.com.compasso.usuario.service.EmailsDeConta;
import br.com.compasso.usuario.service.TokenContaService;
import br.com.compasso.usuario.service.UsuarioService;
import org.springframework.beans.factory.annotation.Value;

/**
 * Encerramento definitivo da conta do professor (RF44, D-016).
 * As mutações de domínio são atômicas; e-mail de confirmação e invalidação de
 * sessões ocorrem somente após o commit.
 */
@Service
public class EncerrarContaUseCase {

    private static final Logger log = LoggerFactory.getLogger(EncerrarContaUseCase.class);

    private final UsuarioService usuarioService;
    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final InativarAlunoUseCase inativarAlunoUseCase;
    private final AnonimizarAlunoUseCase anonimizarAlunoUseCase;
    private final TokenContaService tokenContaService;
    private final PerfilPublicoService perfilPublicoService;
    private final AnalyticsService analyticsService;
    private final AutenticacaoService autenticacaoService;
    private final SessionRegistry sessionRegistry;
    private final EmailSender emailSender;
    private final String urlPublica;
    private final Clock clock;

    public EncerrarContaUseCase(UsuarioService usuarioService,
            ProfessorService professorService,
            AlunoService alunoService,
            InativarAlunoUseCase inativarAlunoUseCase,
            AnonimizarAlunoUseCase anonimizarAlunoUseCase,
            TokenContaService tokenContaService,
            PerfilPublicoService perfilPublicoService,
            AnalyticsService analyticsService,
            AutenticacaoService autenticacaoService,
            SessionRegistry sessionRegistry,
            EmailSender emailSender,
            @Value("${compasso.app.url-publica}") String urlPublica,
            Clock clock) {
        this.usuarioService = usuarioService;
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.inativarAlunoUseCase = inativarAlunoUseCase;
        this.anonimizarAlunoUseCase = anonimizarAlunoUseCase;
        this.tokenContaService = tokenContaService;
        this.perfilPublicoService = perfilPublicoService;
        this.analyticsService = analyticsService;
        this.autenticacaoService = autenticacaoService;
        this.sessionRegistry = sessionRegistry;
        this.emailSender = emailSender;
        this.urlPublica = urlPublica;
        this.clock = clock;
    }

    @Transactional
    public void encerrar(UUID usuarioId, String senha) {
        Usuario usuario = usuarioService.obterPorIdParaAtualizacao(usuarioId);
        if (usuario.isContaEncerrada()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A conta já foi encerrada.");
        }

        if (!autenticacaoService.confirmarSenha(usuarioId, senha)) {
            throw Exceptions.acessoNegado(ErrorCodes.FORBIDDEN, "Senha inválida.");
        }

        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        String emailConfirmacao = usuario.getEmail();
        Instant agora = clock.instant();

        anonimizarAlunos(usuarioId, professor.getId(), senha);

        analyticsService.removerPorProfessorId(professor.getId());
        perfilPublicoService.removerPorProfessorId(professor.getId());
        tokenContaService.removerTodosPorUsuario(usuarioId);
        professorService.anonimizarParaEncerramento(usuarioId);

        String emailAnonimo = "encerrado-" + usuarioId + "@conta-encerrada.invalid";
        usuario.encerrarConta(agora, usuarioService.gerarSenhaInutilizavel());
        usuario.anonimizarEmailAposConfirmacao(emailAnonimo);

        registrarAcoesPosCommit(usuarioId, emailConfirmacao);
    }

    private void anonimizarAlunos(UUID usuarioId, UUID professorId, String senha) {
        List<Aluno> alunos = alunoService.listarTodosParaEncerramento(professorId);
        AlunoAnonimizacaoRequest requisicaoAnonimizacao = new AlunoAnonimizacaoRequest(senha, true);
        for (Aluno aluno : alunos) {
            if (aluno.isAnonimizado()) {
                continue;
            }
            if (aluno.isAtivo()) {
                inativarAlunoUseCase.inativar(usuarioId, aluno.getId());
            }
            anonimizarAlunoUseCase.anonimizar(usuarioId, aluno.getId(), requisicaoAnonimizacao);
        }
    }

    private void registrarAcoesPosCommit(UUID usuarioId, String emailConfirmacao) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            executarAcoesPosEncerramento(usuarioId, emailConfirmacao);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    executarAcoesPosEncerramento(usuarioId, emailConfirmacao);
                } catch (RuntimeException ex) {
                    log.error("Falha em ação pós-commit do encerramento de conta.", ex);
                }
            }
        });
    }

    private void executarAcoesPosEncerramento(UUID usuarioId, String emailConfirmacao) {
        try {
            invalidarSessoes(usuarioId);
        } catch (RuntimeException ex) {
            log.error("Falha ao invalidar sessões após encerramento da conta.", ex);
        }

        // A tentativa de confirmação não pode depender do sucesso da invalidação das sessões.
        enviarConfirmacaoERemoverEmail(emailConfirmacao);
    }

    private void invalidarSessoes(UUID usuarioId) {
        for (Object principal : sessionRegistry.getAllPrincipals()) {
            if (principal instanceof UsuarioAutenticado usuario && usuario.id().equals(usuarioId)) {
                for (SessionInformation sessao : sessionRegistry.getAllSessions(principal, false)) {
                    sessao.expireNow();
                }
            }
        }
    }

    private void enviarConfirmacaoERemoverEmail(String emailConfirmacao) {
        if (emailConfirmacao == null || emailConfirmacao.isBlank()) {
            return;
        }
        try {
            EmailMessage mensagem = EmailsDeConta.confirmacaoEncerramentoConta(emailConfirmacao, urlPublica);
            emailSender.enviar(mensagem);
        } catch (RuntimeException ex) {
            log.error("Falha ao enviar e-mail de confirmação de encerramento da conta.", ex);
        }
    }
}
