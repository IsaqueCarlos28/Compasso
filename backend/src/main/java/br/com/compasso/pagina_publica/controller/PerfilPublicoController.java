package br.com.compasso.pagina_publica.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.application.usecase.PublicarPerfilPublicoUseCase;
import br.com.compasso.pagina_publica.dto.PublicProfilePublicationRequest;
import br.com.compasso.pagina_publica.dto.PublicProfileResponse;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/publico/perfil")
public class PerfilPublicoController {

    private final PerfilPublicoService perfilPublicoService;
    private final PublicarPerfilPublicoUseCase publicarPerfilPublicoUseCase;

    public PerfilPublicoController(PerfilPublicoService perfilPublicoService,
            PublicarPerfilPublicoUseCase publicarPerfilPublicoUseCase) {
        this.perfilPublicoService = perfilPublicoService;
        this.publicarPerfilPublicoUseCase = publicarPerfilPublicoUseCase;
    }

    @GetMapping
    public PublicProfileResponse consultar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return perfilPublicoService.consultarPorUsuario(usuario.id());
    }

    @PostMapping("/publicacao")
    public PublicProfileResponse publicar(@AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody PublicProfilePublicationRequest request) {
        return publicarPerfilPublicoUseCase.publicar(usuario, request);
    }
}
