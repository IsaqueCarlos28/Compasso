package br.com.compasso.application.usecase;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.aluno.dto.AlunoAnonimizacaoPreviaResponse;
import br.com.compasso.aluno.dto.AlunoAnonimizacaoRequest;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.usuario.service.AutenticacaoService;
import br.com.compasso.usuario.service.UsuarioService;

/**
 * Coordena a anonimização do aluno (RF40) entre aluno, agenda e financeiro.
 * A operação é atômica: qualquer falha reverte todas as etapas.
 */
@Service
public class AnonimizarAlunoUseCase {

    private static final List<String> REGISTROS_PRESERVADOS = List.of(
            "identificador do aluno", "professor", "aulas", "planos", "cobranças");

    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final AgendaService agendaService;
    private final FinanceiroService financeiroService;
    private final AutenticacaoService autenticacaoService;
    private final UsuarioService usuarioService;

    public AnonimizarAlunoUseCase(ProfessorService professorService,
            AlunoService alunoService,
            AgendaService agendaService,
            FinanceiroService financeiroService,
            AutenticacaoService autenticacaoService,
            UsuarioService usuarioService) {
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.agendaService = agendaService;
        this.financeiroService = financeiroService;
        this.autenticacaoService = autenticacaoService;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public AlunoAnonimizacaoPreviaResponse previa(UUID usuarioId, UUID alunoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obter(usuarioId, alunoId);

        List<String> dadosPessoais = new ArrayList<>();
        if (!aluno.isAnonimizado()) {
            dadosPessoais.add("nome");
            adicionarSePresente(dadosPessoais, "telefone", aluno.getTelefone());
            adicionarSePresente(dadosPessoais, "email", aluno.getEmail());
            adicionarSePresente(dadosPessoais, "dataNascimento", aluno.getDataNascimento());
            adicionarSePresente(dadosPessoais, "observacoes", aluno.getObservacoes());
            adicionarSePresente(dadosPessoais, "responsavelLegal.nome", aluno.getResponsavelNome());
            adicionarSePresente(dadosPessoais, "responsavelLegal.contato", aluno.getResponsavelContato());
            adicionarSePresente(dadosPessoais, "responsavelLegal.informadoEm", aluno.getResponsavelInformadoEm());
            dadosPessoais.add("observacoes das aulas");
            dadosPessoais.add("descricoes das cobrancas");
        }

        int totalAulas = (int) agendaService.contarAulasDoAluno(professor.getId(), aluno.getId());
        int totalCobrancas = (int) financeiroService.contarCobrancasDoAluno(professor.getId(), aluno.getId());
        return new AlunoAnonimizacaoPreviaResponse(dadosPessoais, REGISTROS_PRESERVADOS, totalAulas, totalCobrancas);
    }

    /**
     * Executa a anonimização recalculando e bloqueando os registros dentro da
     * transação. A ordem de bloqueios é aluno → plano → aula → cobrança.
     */
    @Transactional
    public void anonimizar(UUID usuarioId, UUID alunoId, AlunoAnonimizacaoRequest requisicao) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        // 1) Aluno
        Aluno aluno = alunoService.obterParaAtualizacao(usuarioId, alunoId);

        if (!autenticacaoService.confirmarSenha(usuarioId, requisicao.senha())) {
            throw Exceptions.acessoNegado(ErrorCodes.FORBIDDEN, "Senha inválida.");
        }

        if (aluno.isAnonimizado()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Os dados do aluno já foram anonimizados.");
        }

        // 2) Planos (todos os planos do aluno, garantindo Plano antes de Aula)
        financeiroService.bloquearPlanosDoAluno(professor.getId(), aluno.getId());

        // 3) Aulas (todas, qualquer estado) - limpa observações
        agendaService.limparObservacoesParaAnonimizacao(professor.getId(), aluno.getId());

        // 4) Cobranças (todas, qualquer estado) - limpa descrições
        financeiroService.limparDescricoesParaAnonimizacao(professor.getId(), aluno.getId());

        // 5) Aluno
        alunoService.anonimizarDadosPessoais(aluno);
    }

    private void adicionarSePresente(List<String> campos, String campo, Object valor) {
        if (valor != null) {
            campos.add(campo);
        }
    }
}
