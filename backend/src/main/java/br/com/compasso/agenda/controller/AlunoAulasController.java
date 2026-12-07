package br.com.compasso.agenda.controller;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.agenda.dto.AulaResponse;
import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.service.AgendaService;
import br.com.compasso.agenda.service.AulaResponseMapper;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.web.PageResponse;
import br.com.compasso.usuario.security.UsuarioAutenticado;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/alunos/{alunoId}")
public class AlunoAulasController {

    private static final Set<String> CAMPOS_ORDENACAO = Set.of("id", "inicioEm", "fimEm", "status");

    private final AgendaService agendaService;
    private final AulaResponseMapper aulaResponseMapper;

    public AlunoAulasController(AgendaService agendaService, AulaResponseMapper aulaResponseMapper) {
        this.agendaService = agendaService;
        this.aulaResponseMapper = aulaResponseMapper;
    }

    @GetMapping("/historico-aulas")
    public PageResponse<AulaResponse> historico(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId,
            @PageableDefault(size = 20, sort = "inicioEm", direction = Sort.Direction.DESC) Pageable pageable) {

        Pageable paginacao = paginacaoPermitida(pageable);
        Page<Aula> pagina = agendaService.listarHistoricoAluno(usuario.id(), alunoId, paginacao);
        return aulaResponseMapper.toPage(pagina);
    }

    private Pageable paginacaoPermitida(Pageable pageable) {
        for (Sort.Order ordem : pageable.getSort()) {
            if (!CAMPOS_ORDENACAO.contains(ordem.getProperty())) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("sort", "INVALID_VALUE",
                                "A ordenação permitida é por id, inicioEm, fimEm ou status.")));
            }
        }

        Sort ordenacao = pageable.getSort();
        if (ordenacao.stream().noneMatch(ordem -> ordem.getProperty().equals("id"))) {
            ordenacao = ordenacao.and(Sort.by(Sort.Order.asc("id")));
        }

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), ordenacao);
    }
}
