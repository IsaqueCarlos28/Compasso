package br.com.compasso.pagina_publica.controller;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import br.com.compasso.pagina_publica.dto.ModalidadeCreateRequest;
import br.com.compasso.pagina_publica.dto.ModalidadeGestaoResponse;
import br.com.compasso.pagina_publica.dto.ModalidadePatchRequest;
import br.com.compasso.pagina_publica.service.ModalidadeGestaoService;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/professor/modalidades")
@Validated
public class ModalidadeGestaoController {

    private final ModalidadeGestaoService service;

    public ModalidadeGestaoController(ModalidadeGestaoService service) {
        this.service = service;
    }

    @GetMapping
    public List<ModalidadeGestaoResponse> listar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return service.listar(usuario.id());
    }

    @PostMapping
    public ResponseEntity<ModalidadeGestaoResponse> criar(@AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ModalidadeCreateRequest body) {
        ModalidadeGestaoResponse resp = service.criar(usuario.id(), body);
        URI localizacao = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{modalidadeId}")
                .buildAndExpand(resp.id())
                .toUri();
        return ResponseEntity.created(localizacao).body(resp);
    }

    @PatchMapping(value = "/{modalidadeId}", consumes = "application/merge-patch+json")
    public ModalidadeGestaoResponse atualizar(@AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID modalidadeId,
            @RequestBody ModalidadePatchRequest body) {
        return service.atualizar(usuario.id(), modalidadeId, body);
    }

    @DeleteMapping("/{modalidadeId}")
    public ResponseEntity<Void> desativar(@AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID modalidadeId) {
        service.desativar(usuario.id(), modalidadeId);
        return ResponseEntity.noContent().build();
    }
}
