package br.com.compasso.pagina_publica.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.pagina_publica.dto.IndicadoresAnalyticsResponse;
import br.com.compasso.pagina_publica.dto.RegistrarEventoRequest;
import br.com.compasso.pagina_publica.service.AnalyticsService;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/publico")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final ProfessorService professorService;

    public AnalyticsController(AnalyticsService analyticsService, ProfessorService professorService) {
        this.analyticsService = analyticsService;
        this.professorService = professorService;
    }

    @PostMapping("/{slug}/eventos")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarEvento(@PathVariable String slug, @Valid @RequestBody RegistrarEventoRequest request) {
        analyticsService.registrar(slug, request.tipo());
    }

    @GetMapping("/indicadores")
    public IndicadoresAnalyticsResponse consultarIndicadores(
            @AuthenticationPrincipal UsuarioAutenticado usuario) {
        var professor = professorService.obterPorUsuarioId(usuario.id());
        return analyticsService.consultar(professor.getId());
    }
}