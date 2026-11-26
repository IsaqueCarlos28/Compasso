package br.com.compasso.application.controller;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.application.usecase.EncerrarContaUseCase;
import br.com.compasso.usuario.dto.EncerramentoContaRequest;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/account")
public class AccountEncerramentoController {

    private static final String COOKIE_SESSAO = "JSESSIONID";

    private final EncerrarContaUseCase encerrarContaUseCase;
    private final boolean cookieSeguro;
    private final String cookieSameSite;

    public AccountEncerramentoController(EncerrarContaUseCase encerrarContaUseCase,
            @Value("${server.servlet.session.cookie.secure:false}") boolean cookieSeguro,
            @Value("${server.servlet.session.cookie.same-site:lax}") String cookieSameSite) {
        this.encerrarContaUseCase = encerrarContaUseCase;
        this.cookieSeguro = cookieSeguro;
        this.cookieSameSite = cookieSameSite;
    }

    @PostMapping(value = "/encerramento", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> encerrar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody EncerramentoContaRequest requisicao,
            HttpServletRequest request,
            HttpServletResponse response) {
        encerrarContaUseCase.encerrar(usuario.id(), requisicao.senha());
        expirarCookieSessao(request, response);
        return ResponseEntity.noContent().build();
    }

    private void expirarCookieSessao(HttpServletRequest request, HttpServletResponse response) {
        String contexto = request.getContextPath();
        String caminho = contexto.isEmpty() ? "/" : contexto;
        ResponseCookie cookieRemovido = ResponseCookie.from(COOKIE_SESSAO, "")
                .path(caminho)
                .maxAge(Duration.ZERO)
                .httpOnly(true)
                .secure(cookieSeguro)
                .sameSite(cookieSameSite)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookieRemovido.toString());
    }
}
