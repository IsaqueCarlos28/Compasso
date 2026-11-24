package br.com.compasso.professor.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.professor.dto.ProfessorExportacaoDados;
import br.com.compasso.professor.dto.ProfessorPatchRequest;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.repository.ProfessorRepository;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.usuario.service.UsuarioService;

@Service
public class ProfessorService {

    private final ProfessorRepository professorRepository;
    private final UsuarioService usuarioService;

    public ProfessorService(ProfessorRepository professorRepository, UsuarioService usuarioService) {
        this.professorRepository = professorRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public Professor obterPorUsuarioId(UUID idUsuario) {
        return professorRepository.findByIdUsuario(idUsuario)
                .orElseThrow(() -> Exceptions.naoEncontrado("Professor não encontrado para a conta autenticada."));
    }

    /** Exportação RF44: dados cadastrais do professor sem expor entidade JPA. */
    @Transactional(readOnly = true)
    public ProfessorExportacaoDados obterDadosExportacaoPorUsuarioId(UUID idUsuario) {
        return professorRepository.buscarDadosExportacaoPorUsuarioId(idUsuario)
                .orElseThrow(() -> Exceptions.naoEncontrado("Professor não encontrado para a conta autenticada."));
    }

    @Transactional(readOnly = true)
    public Professor obterPorId(UUID professorId) {
        return professorRepository.findById(professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Professor não encontrado."));
    }

    @Transactional
    public Professor atualizar(UUID idUsuario, ProfessorPatchRequest patch) {
        usuarioService.garantirContaAtivaParaEscrita(idUsuario);
        Professor professor = obterPorUsuarioId(idUsuario);

        String nome = patch.possui("nome")
                ? exigirTexto(patch.getNome(), "nome", "O nome não pode ser nulo ou vazio.")
                : professor.getNome();
        String razaoSocial = patch.possui("razaoSocial")
                ? exigirTexto(patch.getRazaoSocial(), "razaoSocial",
                        "A razão social não pode ser nula ou vazia.")
                : professor.getRazaoSocial();

        professor.atualizarDados(nome, razaoSocial);
        return professorRepository.save(professor);
    }

    private String exigirTexto(String valor, String campo, String mensagem) {
        if (valor == null || valor.isBlank()) {
            throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.",
                    List.of(new ValidationError(campo, "INVALID_VALUE", mensagem)));
        }
        return valor.trim();
    }

    @Transactional(readOnly = true)
    public boolean cnpjJaCadastrado(String cnpj) {
        return professorRepository.existsByCnpj(cnpj);
    }

    @Transactional(readOnly = true)
    public boolean isContaEncerrada(UUID professorId) {
        return professorRepository.isContaEncerradaPorProfessorId(professorId);
    }

    @Transactional
    public Professor criar(UUID idUsuario, String nome, String razaoSocial, String cnpj, String emailContato,
            String telefoneContato) {
        Professor professor = new Professor(idUsuario, nome, razaoSocial, cnpj, emailContato, telefoneContato);
        return professorRepository.save(professor);
    }

    /**
     * Atualiza canais públicos pelo fluxo de publicação da página.
     * Pré-condição: valores já validados/normalizados pela borda da API de publicação.
     */
    @Transactional
    public Professor atualizarCanaisPublicos(UUID idUsuario, String emailContato, String telefoneContato,
            String instagramUrl) {
        usuarioService.garantirContaAtivaParaEscrita(idUsuario);
        Professor professor = obterPorUsuarioId(idUsuario);
        professor.atualizarCanaisPublicos(emailContato, telefoneContato, instagramUrl);
        return professorRepository.save(professor);
    }

    /** Anonimiza dados cadastrais do professor no encerramento da conta (RF44). */
    @Transactional
    public Professor anonimizarParaEncerramento(UUID usuarioId) {
        Professor professor = obterPorUsuarioId(usuarioId);
        String base = professor.getId().toString().replace("-", "").toUpperCase();
        String cnpjAnonimo = base.substring(0, 12) + "00";
        professor.anonimizarDadosPessoais("Professor encerrado", "Conta encerrada", cnpjAnonimo);
        return professorRepository.save(professor);
    }
}
