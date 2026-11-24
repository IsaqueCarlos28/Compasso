package br.com.compasso.usuario.service;

import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.usuario.entity.Usuario;
import br.com.compasso.usuario.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final EntityManager entityManager;
    private final String hashFicticio;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
            EntityManager entityManager) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.entityManager = entityManager;
        // Hash descartável usado para manter tempo de resposta semelhante quando
        // o e-mail informado não existe.
        this.hashFicticio = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public static String normalizarEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional(readOnly = true)
    public Optional<Usuario> buscarPorEmail(String emailNormalizado) {
        return usuarioRepository.findByEmail(emailNormalizado);
    }

    @Transactional(readOnly = true)
    public Usuario obterPorId(UUID id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> Exceptions.naoEncontrado("Conta não encontrada."));
    }

    /** Exportação RF44: e-mail de acesso sem expor a entidade Usuario/senhaHash. */
    @Transactional(readOnly = true)
    public String obterEmailPorId(UUID id) {
        return usuarioRepository.findEmailById(id)
                .orElseThrow(() -> Exceptions.naoEncontrado("Conta não encontrada."));
    }

    @Transactional
    public Usuario criarConta(String emailNormalizado, String senha) {
        PasswordPolicy.validar(senha);
        Usuario usuario = new Usuario(emailNormalizado, passwordEncoder.encode(senha));
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public void marcarEmailVerificado(UUID usuarioId) {
        Usuario usuario = obterPorId(usuarioId);
        usuario.marcarEmailVerificado(Instant.now());
    }

    @Transactional
    public void definirNovaSenha(UUID usuarioId, String novaSenha) {
        Usuario usuario = obterPorIdParaAtualizacao(usuarioId);
        usuario.alterarSenha(passwordEncoder.encode(novaSenha));
        usuario.desbloquear();
    }

    public String codificarSenha(String senha) {
        return passwordEncoder.encode(senha);
    }

    public boolean senhaConfere(String senha, String senhaHash) {
        return passwordEncoder.matches(senha, senhaHash);
    }

    /** Consome tempo equivalente a uma verificação real, sem revelar ausência da conta. */
    public void executarComparacaoFicticia(String senha) {
        passwordEncoder.matches(senha, hashFicticio);
    }

    @Transactional
    public Usuario obterPorIdParaAtualizacao(UUID id) {
        Usuario usuario = usuarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> Exceptions.naoEncontrado("Conta não encontrada."));
        // Garante estado atualizado quando a entidade já estava no persistence context
        // (ex.: busca por e-mail seguida de lock concorrente com encerramento RF44).
        entityManager.refresh(usuario, LockModeType.PESSIMISTIC_WRITE);
        return usuario;
    }

    /**
     * Serializa escritas do professor com o encerramento de conta (RF44/RF45):
     * adquire lock pessimista no usuário e rejeita conta encerrada.
     */
    @Transactional
    public Usuario garantirContaAtivaParaEscrita(UUID usuarioId) {
        Usuario usuario = obterPorIdParaAtualizacao(usuarioId);
        if (usuario.isContaEncerrada()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A conta está encerrada.");
        }
        return usuario;
    }

    public String gerarSenhaInutilizavel() {
        return passwordEncoder.encode(UUID.randomUUID().toString());
    }


}
