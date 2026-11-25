package br.com.compasso.usuario.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.LimiteExcedidoException;
import br.com.compasso.usuario.entity.Usuario;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * AutenticaÃƒÂ§ÃƒÂ£o por credenciais com bloqueio temporÃƒÂ¡rio apÃƒÂ³s cinco falhas
 * consecutivas. A resposta nÃƒÂ£o distingue e-mail existente de inexistente.
 */
@Service
public class AutenticacaoService {

    private final UsuarioService usuarioService;
    private final TentativasEmailInexistente tentativasEmailInexistente;
    private final LimitadorReautenticacaoSensivel limitadorReautenticacaoSensivel;
    private final Clock clock;

    public AutenticacaoService(UsuarioService usuarioService, TentativasEmailInexistente tentativasEmailInexistente,
            LimitadorReautenticacaoSensivel limitadorReautenticacaoSensivel, Clock clock) {
        this.usuarioService = usuarioService;
        this.tentativasEmailInexistente = tentativasEmailInexistente;
        this.limitadorReautenticacaoSensivel = limitadorReautenticacaoSensivel;
        this.clock = clock;
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Usuario autenticar(String emailBruto, String senha) {
        return autenticarInterno(emailBruto, senha);
    }

    /**
     * Autentica e registra a sessÃƒÂ£o dentro da mesma transaÃƒÂ§ÃƒÂ£o que bloqueia o
     * usuÃƒÂ¡rio. Isso impede que o encerramento de conta invalide sessÃƒÂµes conhecidas
     * e um login concorrente registre uma nova sessÃƒÂ£o apÃƒÂ³s essa invalidaÃƒÂ§ÃƒÂ£o.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public void autenticarERegistrarSessao(String emailBruto, String senha, HttpServletRequest request,
            HttpServletResponse response, SecurityContextRepository securityContextRepository,
            CookieCsrfTokenRepository csrfTokenRepository, SessionRegistry sessionRegistry) {

        Usuario usuario = autenticarInterno(emailBruto, senha);

        HttpSession sessaoExistente = request.getSession(false);
        String idSessaoAnterior = sessaoExistente != null ? sessaoExistente.getId() : null;
        if (sessaoExistente != null) {
            request.changeSessionId();
        }

        UsuarioAutenticado principal = new UsuarioAutenticado(usuario.getId(), usuario.getEmail());
        var autenticacao = UsernamePasswordAuthenticationToken.authenticated(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_PROFESSOR")));

        var contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        SecurityContextHolder.setContext(contexto);
        securityContextRepository.saveContext(contexto, request, response);
        HttpSession sessao = request.getSession(true);

        if (idSessaoAnterior != null && !idSessaoAnterior.equals(sessao.getId())) {
            sessionRegistry.removeSessionInformation(idSessaoAnterior);
        }
        removerRegistroSeTransacaoReverter(sessao, sessionRegistry);
        sessionRegistry.registerNewSession(sessao.getId(), principal);

        CsrfToken novoToken = csrfTokenRepository.generateToken(request);
        csrfTokenRepository.saveToken(novoToken, request, response);
        request.setAttribute(CsrfToken.class.getName(), novoToken);
        request.setAttribute(novoToken.getParameterName(), novoToken);
    }

    private Usuario autenticarInterno(String emailBruto, String senha) {
        String email = UsuarioService.normalizarEmail(emailBruto);
        Instant agora = clock.instant();

        Optional<Usuario> encontrado = usuarioService.buscarPorEmail(email);

        if (encontrado.isEmpty()) {
            usuarioService.executarComparacaoFicticia(senha);
            tentativasEmailInexistente.registrarFalha(email, agora);
            throw credenciaisInvalidas();
        }

        Usuario usuario = usuarioService.obterPorIdParaAtualizacao(encontrado.get().getId());

        if (usuario.estaBloqueado(agora)) {
            throw bloqueado(agora, usuario.getBloqueadoAte());
        }

        if (!usuarioService.senhaConfere(senha, usuario.getSenhaHash())) {
            usuario.registrarFalhaDeLogin(agora);

            if (usuario.estaBloqueado(agora)) {
                throw bloqueado(agora, usuario.getBloqueadoAte());
            }

            throw credenciaisInvalidas();
        }

        if (!usuario.podeAutenticar()) {
            throw Exceptions.acessoNegado(ErrorCodes.ACCOUNT_DISABLED, "Esta conta nÃƒÂ£o estÃƒÂ¡ disponÃƒÂ­vel para acesso.");
        }

        if (!usuario.isEmailVerificado()) {
            throw Exceptions.acessoNegado(ErrorCodes.EMAIL_NOT_VERIFIED,
                    "Confirme o endereÃƒÂ§o de e-mail antes de acessar.");
        }

        usuario.registrarAcessoBemSucedido(agora);
        return usuario;
    }

    private void removerRegistroSeTransacaoReverter(HttpSession sessao, SessionRegistry sessionRegistry) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != TransactionSynchronization.STATUS_COMMITTED) {
                    sessionRegistry.removeSessionInformation(sessao.getId());
                    try {
                        sessao.invalidate();
                    } catch (IllegalStateException ignorada) {
                        // SessÃƒÂ£o jÃƒÂ¡ invÃƒÂ¡lida.
                    }
                }
            }
        });
    }

    /**
     * Confirma a senha do usuário autenticado para operações sensíveis. A tentativa
     * é reservada antes da comparação BCrypt para limitar rajadas concorrentes.
     * O limite é independente do bloqueio de login e compartilhado entre operações
     * sensíveis do mesmo usuário.
     */
    @Transactional(readOnly = true)
    public boolean confirmarSenha(UUID usuarioId, String senha) {
        var reserva = limitadorReautenticacaoSensivel.reservarTentativa(usuarioId);
        try {
            Usuario usuario = usuarioService.obterPorId(usuarioId);
            boolean senhaValida = usuarioService.senhaConfere(senha, usuario.getSenhaHash());
            if (!senhaValida) {
                reserva.confirmarFalha();
                return false;
            }
            reserva.confirmarSucesso();
            return true;
        } catch (RuntimeException ex) {
            reserva.cancelar();
            throw ex;
        }
    }

    private LimiteExcedidoException bloqueado(Instant agora, Instant bloqueadoAte) {
        return new LimiteExcedidoException(ErrorCodes.ACCOUNT_LOCKED,
                "Muitas tentativas de acesso. Tente novamente mais tarde.", Duration.between(agora, bloqueadoAte));
    }
    private br.com.compasso.shared.error.ApiException credenciaisInvalidas() {
        return Exceptions.naoAutenticado(ErrorCodes.INVALID_CREDENTIALS, "E-mail ou senha inválidos.");
    }
}
