package br.com.compasso.pagina_publica.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.pagina_publica.dto.PublicPageResponse;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;

@RestController
@RequestMapping("/api/v1/publico")
public class PublicPageController {

    private final PerfilPublicoService perfilPublicoService;

    public PublicPageController(PerfilPublicoService perfilPublicoService) {
        this.perfilPublicoService = perfilPublicoService;
    }

    @GetMapping("/{slug}")
    public PublicPageResponse consultar(@PathVariable String slug) {
        return perfilPublicoService.consultarPorSlug(slug);
    }
}
