package br.com.compasso.application.usecase;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.aluno.dto.InativacaoPreviaResponse;
import br.com.compasso.aluno.dto.InativacaoResultadoResponse;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.financeiro.service.InativacaoCobrancasResumo;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.usuario.service.UsuarioService;

/**
 * Coordena a inativação do aluno entre os módulos aluno, agenda e financeiro.
 * A operação é atômica: qualquer falha reverte todas as etapas.
 */
@Service
public class InativarAlunoUseCase {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final AgendaService agendaService;
    private final FinanceiroService financeiroService;
    private final UsuarioService usuarioService;
    private final Clock clock;

    public InativarAlunoUseCase(ProfessorService professorService,
            AlunoService alunoService,
            AgendaService agendaService,
            FinanceiroService financeiroService,
            UsuarioService usuarioService,
            Clock clock) {
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.agendaService = agendaService;
        this.financeiroService = financeiroService;
        this.usuarioService = usuarioService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public InativacaoPreviaResponse previa(UUID usuarioId, UUID alunoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obter(usuarioId, alunoId);

        List<Aula> aulasFuturas = agendaService.listarFuturasAgendadasParaInativacao(professor.getId(), aluno.getId());
        List<UUID> aulaIds = aulasFuturas.stream().map(Aula::getId).toList();
        InativacaoCobrancasResumo cobrancas = financeiroService.contarCobrancasParaInativacao(professor.getId(), aulaIds);

        return new InativacaoPreviaResponse(
                aulasFuturas.size(),
                cobrancas.cobrancasPendentesCancelaveis(),
                cobrancas.cobrancasPagasRelacionadas());
    }

    /**
     * Executa a inativação recalculando os efeitos dentro da transação. A ordem
     * de bloqueios é aluno → plano → aula → cobrança.
     */
    @Transactional
    public InativacaoResultadoResponse inativar(UUID usuarioId, UUID alunoId) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        // 1) Aluno
        Aluno aluno = alunoService.obterParaAtualizacao(usuarioId, alunoId);

        // 2) Planos (todos os planos do aluno, garantindo Plano antes de Aula)
        financeiroService.bloquearPlanosDoAluno(professor.getId(), aluno.getId());

        // 3) Aulas futuras agendadas
        List<UUID> aulasCanceladasIds = agendaService.cancelarAulasFuturasAgendadasParaInativacao(
                professor.getId(), aluno.getId());

        // 4) Cobranças pendentes vinculadas às aulas canceladas
        int cobrancasCanceladas = financeiroService.cancelarCobrancasPendentesPorAulasParaInativacao(
                professor.getId(), aluno.getId(), aulasCanceladasIds);

        // 5) Plano ativo
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        financeiroService.encerrarPlanoAtivoParaInativacao(professor.getId(), aluno.getId(), hoje);

        // 6) Aluno
        alunoService.inativar(aluno);

        return new InativacaoResultadoResponse(aluno.getId(), aulasCanceladasIds.size(), cobrancasCanceladas);
    }
}
