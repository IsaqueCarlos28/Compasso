package br.com.compasso.usuario.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import br.com.compasso.shared.email.EmailDispatcher;
import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.usuario.entity.TipoToken;
import br.com.compasso.usuario.entity.Usuario;
import br.com.compasso.usuario.security.UsuarioAutenticado;

/**
 * Casos de uso de verificação de e-mail e recuperação de senha. Todas as
 * respostas públicas são genéricas: a existência da conta nunca é revelada.
 */
@Service
public class ContaService {

    private static final Logger log = LoggerFactory.getLogger(ContaService.class);

    private final UsuarioService usuarioService;
    private final TokenContaService tokenContaService;
    private final LimitadorDeReenvio limitadorDeReenvio;
    private final EmailDispatcher emailDispatcher;
    private final SessionRegistry sessionRegistry;
    private final String urlPublica;

    public ContaService(UsuarioService usuarioService, TokenContaService tokenContaService,
            LimitadorDeReenvio limitadorDeReenvio, EmailDispatcher emailDispatcher,
            SessionRegistry sessionRegistry, @Value("${compasso.app.url-publica}") String urlPublica) {
        this.usuarioService = usuarioService;
        this.tokenContaService = tokenContaService;
        this.limitadorDeReenvio = limitadorDeReenvio;
        this.emailDispatcher = emailDispatcher;
        this.sessionRegistry = sessionRegistry;
        this.urlPublica = urlPublica;
    }

    @Transactional
    public void enviarEmailDeVerificacao(Usuario usuario) {
        Usuario usuarioBloqueado = usuarioService.obterPorIdParaAtualizacao(usuario.getId());
        if (!usuarioBloqueado.podeAutenticar() || usuarioBloqueado.isEmailVerificado()) {
            return;
        }
        String token = tokenContaService.emitir(usuarioBloqueado.getId(), TipoToken.VERIFICACAO_EMAIL);
        emailDispatcher.enviarAposCommit(EmailsDeConta.verificacao(usuarioBloqueado.getEmail(), urlPublica, token));
    }

    @Transactional
    public void reenviarVerificacao(String emailBruto) {
        String email = UsuarioService.normalizarEmail(emailBruto);
        limitadorDeReenvio.verificar(email, TipoToken.VERIFICACAO_EMAIL);

        Optional<Usuario> usuario = usuarioService.buscarPorEmail(email);
        if (usuario.isEmpty()) {
            return;
        }
        Usuario usuarioBloqueado;
        try {
            usuarioBloqueado = usuarioService.obterPorIdParaAtualizacao(usuario.get().getId());
        } catch (ApiException ex) {
            if (ex.status().value() == 404) {
                return;
            }
            throw ex;
        }
        if (!usuarioBloqueado.podeAutenticar() || usuarioBloqueado.isEmailVerificado()) {
            return;
        }
        String token = tokenContaService.emitir(usuarioBloqueado.getId(), TipoToken.VERIFICACAO_EMAIL);
        emailDispatcher.enviarAposCommit(EmailsDeConta.verificacao(usuarioBloqueado.getEmail(), urlPublica, token));
    }

    @Transactional
    public void verificarEmail(String tokenBruto) {
        UUID usuarioId = tokenContaService.resolverUsuarioId(tokenBruto, TipoToken.VERIFICACAO_EMAIL);
        Usuario usuario = usuarioService.obterPorIdParaAtualizacao(usuarioId);
        if (!usuario.podeAutenticar()) {
            throw tokenInvalido();
        }
        tokenContaService.consumirAposBloqueioUsuario(tokenBruto, TipoToken.VERIFICACAO_EMAIL, usuario.getId());
        usuario.marcarEmailVerificado(java.time.Instant.now());
    }

    @Transactional
    public void solicitarRecuperacaoDeSenha(String emailBruto) {
        String email = UsuarioService.normalizarEmail(emailBruto);
        limitadorDeReenvio.verificar(email, TipoToken.RECUPERACAO_SENHA);

        Optional<Usuario> usuario = usuarioService.buscarPorEmail(email);
        if (usuario.isEmpty()) {
            return;
        }
        Usuario usuarioBloqueado;
        try {
            usuarioBloqueado = usuarioService.obterPorIdParaAtualizacao(usuario.get().getId());
        } catch (ApiException ex) {
            if (ex.status().value() == 404) {
                return;
            }
            throw ex;
        }
        if (!usuarioBloqueado.podeAutenticar() || !usuarioBloqueado.isEmailVerificado()) {
            return;
        }
        String token = tokenContaService.emitir(usuarioBloqueado.getId(), TipoToken.RECUPERACAO_SENHA);
        emailDispatcher.enviarAposCommit(
                EmailsDeConta.recuperacaoDeSenha(usuarioBloqueado.getEmail(), urlPublica, token));
    }

    @Transactional
    public void confirmarRecuperacaoDeSenha(String tokenBruto, String novaSenha) {
        PasswordPolicy.validar(novaSenha);
        UUID usuarioId = tokenContaService.resolverUsuarioId(tokenBruto, TipoToken.RECUPERACAO_SENHA);
        Usuario usuario = usuarioService.obterPorIdParaAtualizacao(usuarioId);
        if (!usuario.podeAutenticar() || !usuario.isEmailVerificado()) {
            throw tokenInvalido();
        }
        tokenContaService.consumirAposBloqueioUsuario(tokenBruto, TipoToken.RECUPERACAO_SENHA, usuario.getId());
        usuario.alterarSenha(usuarioService.codificarSenha(novaSenha));
        usuario.desbloquear();
        List<String> sessoesParaInvalidar = coletarSessoesDoUsuario(usuario.getId());
        invalidarSessoesAposCommit(usuario.getId(), sessoesParaInvalidar);
    }

    @Transactional
    public void enviarAvisoDeEmailExistente(String emailBruto) {
        String email = UsuarioService.normalizarEmail(emailBruto);
        emailDispatcher.enviarAposCommit(EmailsDeConta.avisoEmailJaCadastrado(email, urlPublica));
    }

    private List<String> coletarSessoesDoUsuario(UUID usuarioId) {
        List<String> ids = new ArrayList<>();
        for (Object principal : sessionRegistry.getAllPrincipals()) {
            if (principal instanceof UsuarioAutenticado usuario && usuario.id().equals(usuarioId)) {
                for (SessionInformation sessao : sessionRegistry.getAllSessions(principal, false)) {
                    ids.add(sessao.getSessionId());
                }
            }
        }
        return ids;
    }

    private void invalidarSessoesAposCommit(UUID usuarioId, List<String> sessoesParaInvalidar) {
        if (sessoesParaInvalidar.isEmpty()) {
            return;
        }
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            invalidarSessoes(usuarioId, sessoesParaInvalidar);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                invalidarSessoes(usuarioId, sessoesParaInvalidar);
            }
        });
    }

    private void invalidarSessoes(UUID usuarioId, List<String> sessoesParaInvalidar) {
        for (String sessionId : sessoesParaInvalidar) {
            try {
                SessionInformation sessao = sessionRegistry.getSessionInformation(sessionId);
                if (sessao != null) {
                    sessao.expireNow();
                }
            } catch (RuntimeException ex) {
                log.error("Falha ao invalidar sessão após recuperação de senha. usuarioId={}, sessionId={}",
                        usuarioId, sessionId, ex);
            }
        }
    }

    private static ApiException tokenInvalido() {
        return Exceptions.conflito(ErrorCodes.TOKEN_INVALID_OR_EXPIRED,
                "O token é inválido, expirou ou já foi utilizado.");
    }
}