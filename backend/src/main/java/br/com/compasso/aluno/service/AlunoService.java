package br.com.compasso.aluno.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.aluno.dto.AlunoCreateRequest;
import br.com.compasso.aluno.dto.AlunoPatchRequest;
import br.com.compasso.aluno.dto.ResponsavelLegalPatchRequest;
import br.com.compasso.aluno.dto.ResponsavelLegalRequest;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.repository.AlunoRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;

/**
 * Regras do módulo aluno. Todas as operações resolvem o professor pela sessão
 * autenticada e restringem qualquer consulta ao escopo desse professor; aluno
 * de outro professor é tratado como inexistente (404).
 */
@Service
public class AlunoService {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");
    private static final int IDADE_MAIORIDADE = 18;

    private final AlunoRepository alunoRepository;
    private final ProfessorService professorService;
    private final Clock clock;

    public AlunoService(AlunoRepository alunoRepository, ProfessorService professorService, Clock clock) {
        this.alunoRepository = alunoRepository;
        this.professorService = professorService;
        this.clock = clock;
    }

    @Transactional
    public Aluno criar(UUID usuarioId, AlunoCreateRequest requisicao) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        List<ValidationError> erros = new ArrayList<>();
        validarResponsavel(requisicao.dataNascimento(), requisicao.responsavelLegal(), erros);
        if (!erros.isEmpty()) {
            throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", erros);
        }

        ResponsavelLegalRequest responsavel = requisicao.responsavelLegal();
        Instant agora = clock.instant();

        Aluno aluno = new Aluno(
                professor.getId(),
                requisicao.nome().trim(),
                requisicao.telefone().trim(),
                requisicao.dataNascimento(),
                opcional(requisicao.email()),
                opcional(requisicao.observacoes()),
                responsavel == null ? null : responsavel.nome().trim(),
                responsavel == null ? null : responsavel.contato().trim(),
                responsavel == null ? null : agora);

        return alunoRepository.save(aluno);
    }

    @Transactional(readOnly = true)
    public Page<Aluno> listar(UUID usuarioId, String nome, Boolean ativo, Pageable pageable) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        String filtroNome = opcional(nome);
        boolean somenteAtivos = ativo == null || ativo;

        if (filtroNome == null) {
            return alunoRepository.findByProfessorIdAndAtivo(professor.getId(), somenteAtivos, pageable);
        }
        return alunoRepository.findByProfessorIdAndNomeContainingIgnoreCaseAndAtivo(professor.getId(), filtroNome,
                somenteAtivos, pageable);
    }

    @Transactional(readOnly = true)
    public Aluno obter(UUID usuarioId, UUID alunoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        return buscarDoProfessor(professor.getId(), alunoId);
    }

    @Transactional
    public Aluno atualizar(UUID usuarioId, UUID alunoId, AlunoPatchRequest patch) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = buscarDoProfessor(professor.getId(), alunoId);

        String nome = patch.possui("nome") ? patch.getNome() : aluno.getNome();
        String telefone = patch.possui("telefone") ? patch.getTelefone() : aluno.getTelefone();
        LocalDate dataNascimento = patch.possui("dataNascimento")
                ? patch.getDataNascimento()
                : aluno.getDataNascimento();
        String email = patch.possui("email") ? opcional(patch.getEmail()) : aluno.getEmail();
        String observacoes = patch.possui("observacoes") ? opcional(patch.getObservacoes()) : aluno.getObservacoes();
        ResponsavelLegalRequest responsavel = responsavelMesclado(aluno, patch);

        List<ValidationError> erros = new ArrayList<>();
        exigirTexto(erros, "nome", nome, "O nome é obrigatório.");
        exigirTexto(erros, "telefone", telefone, "O telefone é obrigatório.");
        if (dataNascimento == null) {
            erros.add(new ValidationError("dataNascimento", "REQUIRED", "A data de nascimento é obrigatória."));
        }
        validarDadosResponsavel(responsavel, erros);
        validarResponsavel(dataNascimento, responsavel, erros);
        if (!erros.isEmpty()) {
            throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", erros);
        }

        boolean responsavelAlterado = patch.possui("responsavelLegal")
                && patch.getResponsavelLegal() != null
                && patch.getResponsavelLegal().possuiDados();

        Instant informadoEm;
        if (responsavel == null) {
            informadoEm = null;
        } else if (responsavelAlterado) {
            informadoEm = clock.instant();
        } else {
            informadoEm = aluno.getResponsavelInformadoEm();
        }

        aluno.atualizarDados(
                nome.trim(),
                telefone.trim(),
                dataNascimento,
                email,
                observacoes,
                responsavel == null ? null : responsavel.nome().trim(),
                responsavel == null ? null : responsavel.contato().trim(),
                informadoEm);

        return alunoRepository.save(aluno);
    }

    private Aluno buscarDoProfessor(UUID professorId, UUID alunoId) {
        return alunoRepository.buscarPorIdEProfessor(alunoId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Aluno não encontrado."));
    }

    private ResponsavelLegalRequest responsavelMesclado(Aluno aluno, AlunoPatchRequest patch) {
        if (!patch.possui("responsavelLegal")) {
            return responsavelAtual(aluno);
        }

        ResponsavelLegalPatchRequest alteracao = patch.getResponsavelLegal();
        if (alteracao == null) {
            return null;
        }
        if (!alteracao.possuiDados()) {
            return responsavelAtual(aluno);
        }

        String nome = alteracao.possui("nome") ? alteracao.getNome() : aluno.getResponsavelNome();
        String contato = alteracao.possui("contato") ? alteracao.getContato() : aluno.getResponsavelContato();
        return new ResponsavelLegalRequest(nome, contato);
    }

    private ResponsavelLegalRequest responsavelAtual(Aluno aluno) {
        if (aluno.getResponsavelNome() == null && aluno.getResponsavelContato() == null) {
            return null;
        }
        return new ResponsavelLegalRequest(aluno.getResponsavelNome(), aluno.getResponsavelContato());
    }

    private void validarDadosResponsavel(ResponsavelLegalRequest responsavel, List<ValidationError> erros) {
        if (responsavel == null) {
            return;
        }
        exigirTexto(erros, "responsavelLegal.nome", responsavel.nome(),
                "O nome do responsável legal é obrigatório.");
        exigirTexto(erros, "responsavelLegal.contato", responsavel.contato(),
                "O contato do responsável legal é obrigatório.");
    }

    private void validarResponsavel(LocalDate dataNascimento, ResponsavelLegalRequest responsavel,
            List<ValidationError> erros) {
        if (dataNascimento != null && menorDeIdade(dataNascimento) && responsavel == null) {
            erros.add(new ValidationError("responsavelLegal", "REQUIRED",
                    "O responsável legal é obrigatório para alunos menores de 18 anos."));
        }
    }

    private boolean menorDeIdade(LocalDate dataNascimento) {
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        return Period.between(dataNascimento, hoje).getYears() < IDADE_MAIORIDADE;
    }

    private void exigirTexto(List<ValidationError> erros, String campo, String valor, String mensagem) {
        if (valor == null || valor.isBlank()) {
            erros.add(new ValidationError(campo, "REQUIRED", mensagem));
        }
    }

    private String opcional(String valor) {
        if (valor == null) {
            return null;
        }
        String normalizado = valor.trim();
        return normalizado.isEmpty() ? null : normalizado;
    }
}
