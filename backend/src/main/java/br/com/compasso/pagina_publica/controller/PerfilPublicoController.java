package br.com.compasso.pagina_publica.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.pagina_publica.dto.PublicProfileResponse;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;
import br.com.compasso.usuario.security.UsuarioAutenticado;

@RestController
@RequestMapping("/api/v1/publico/perfil")
public class PerfilPublicoController {

    private final PerfilPublicoService perfilPublicoService;

    public PerfilPublicoController(PerfilPublicoService perfilPublicoService) {
        this.perfilPublicoService = perfilPublicoService;
    }

    @GetMapping
    public PublicProfileResponse consultar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return perfilPublicoService.consultarPorUsuario(usuario.id());
    }
}
