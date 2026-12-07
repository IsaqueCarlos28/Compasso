package br.com.compasso.agenda.controller;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.agenda.dto.AulaCreateRequest;
import br.com.compasso.agenda.dto.AulaCreationPreviewResponse;
import br.com.compasso.agenda.dto.AulaCreationResult;
import br.com.compasso.agenda.dto.AulaExistenciaResponse;
import br.com.compasso.agenda.dto.AulaPatchRequest;
import br.com.compasso.agenda.dto.AulaResponse;
import br.com.compasso.agenda.dto.AulaStatusPatchRequest;
import br.com.compasso.agenda.dto.CancelamentoPreviaResponse;
import br.com.compasso.agenda.dto.RemarcacaoRequest;
import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.entity.StatusAula;
import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.agenda.service.AulaResponseMapper;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.web.PageResponse;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

/** Endpoints de agenda conforme o contrato HTTP versionado. */
@RestController
@RequestMapping("/api/v1/aulas")
public class AgendaController {

    private static final Set<String> CAMPOS_ORDENACAO = Set.of("inicioEm", "fimEm", "status", "id");

    private final AgendaService agendaService;
    private final AulaResponseMapper aulaResponseMapper;

    public AgendaController(AgendaService agendaService, AulaResponseMapper aulaResponseMapper) {
        this.agendaService = agendaService;
        this.aulaResponseMapper = aulaResponseMapper;
    }

    @GetMapping
    public PageResponse<AulaResponse> listar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam OffsetDateTime inicio,
            @RequestParam OffsetDateTime fim,
            @RequestParam(required = false) UUID alunoId,
            @RequestParam(required = false) StatusAula status,
            @PageableDefault(size = 20, sort = "inicioEm", direction = Sort.Direction.ASC) Pageable pageable) {

        Page<Aula> pagina = agendaService.listar(usuario.id(), inicio, fim, alunoId, status,
                paginacaoPermitida(pageable));
        return aulaResponseMapper.toPage(pagina);
    }

    @GetMapping("/existencia")
    public AulaExistenciaResponse existencia(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return new AulaExistenciaResponse(agendaService.existeAula(usuario.id()));
    }

    @PostMapping("/previa")
    public AulaCreationPreviewResponse previa(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody AulaCreateRequest requisicao) {

        return agendaService.previa(usuario.id(), requisicao);
    }

    @PostMapping
    public ResponseEntity<AulaCreationResult> criar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody AulaCreateRequest requisicao) {

        return ResponseEntity.status(HttpStatus.CREATED).body(agendaService.criar(usuario.id(), requisicao));
    }

    @GetMapping("/{aulaId}")
    public AulaResponse obter(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId) {

        return aulaResponseMapper.toResponse(agendaService.obter(usuario.id(), aulaId));
    }

    @PatchMapping(value = "/{aulaId}", consumes = "application/merge-patch+json")
    public AulaResponse atualizar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId,
            @Valid @RequestBody AulaPatchRequest patch) {

        return aulaResponseMapper.toResponse(agendaService.editar(usuario.id(), aulaId, patch));
    }

    @PostMapping("/{aulaId}/remarcacao")
    public AulaResponse remarcar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId,
            @Valid @RequestBody RemarcacaoRequest requisicao) {

        return aulaResponseMapper.toResponse(agendaService.remarcar(usuario.id(), aulaId, requisicao));
    }

    @GetMapping("/{aulaId}/cancelamento/previa")
    public CancelamentoPreviaResponse previaCancelamento(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId) {

        return agendaService.previaCancelamento(usuario.id(), aulaId);
    }

    @PostMapping("/{aulaId}/cancelamento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId) {

        agendaService.cancelar(usuario.id(), aulaId);
    }

    @PatchMapping(value = "/{aulaId}/status", consumes = "application/merge-patch+json")
    public AulaResponse registrarStatus(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID aulaId,
            @Valid @RequestBody AulaStatusPatchRequest requisicao) {

        return aulaResponseMapper.toResponse(agendaService.registrarStatus(usuario.id(), aulaId, requisicao));
    }

    /**
     * Mantém a ordenação determinística do contrato: apenas campos conhecidos
     * são aceitos e o identificador entra como critério secundário.
     */
    private Pageable paginacaoPermitida(Pageable pageable) {
        for (Sort.Order ordem : pageable.getSort()) {
            if (!CAMPOS_ORDENACAO.contains(ordem.getProperty())) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("sort", "INVALID_VALUE",
                                "A ordenação permitida é por inicioEm, fimEm, status ou id.")));
            }
        }

        Sort ordenacao = pageable.getSort();
        if (ordenacao.stream().noneMatch(ordem -> ordem.getProperty().equals("id"))) {
            ordenacao = ordenacao.and(Sort.by(Sort.Order.asc("id")));
        }

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), ordenacao);
    }
}
