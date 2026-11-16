package br.com.compasso.financeiro.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.financeiro.dto.PlanoCreateRequest;
import br.com.compasso.financeiro.dto.PlanoPatchRequest;
import br.com.compasso.financeiro.dto.PlanoResponse;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
public class FinanceiroController {

    private final FinanceiroService financeiroService;

    public FinanceiroController(FinanceiroService financeiroService) {
        this.financeiroService = financeiroService;
    }

    @GetMapping("/alunos/{alunoId}/planos")
    public List<PlanoResponse> listarPlanos(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId) {

        return financeiroService.listar(usuario.id(), alunoId);
    }

    @PostMapping("/alunos/{alunoId}/planos")
    public ResponseEntity<PlanoResponse> criarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId,
            @Valid @RequestBody PlanoCreateRequest requisicao) {

        PlanoResponse resposta = financeiroService.criar(usuario.id(), alunoId, requisicao);
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }

    @GetMapping("/planos/{planoId}")
    public PlanoResponse obterPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId) {

        return financeiroService.obter(usuario.id(), planoId);
    }

    @PatchMapping(value = "/planos/{planoId}", consumes = "application/merge-patch+json")
    public PlanoResponse atualizarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId,
            @Valid @RequestBody PlanoPatchRequest patch) {

        return financeiroService.atualizar(usuario.id(), planoId, patch);
    }

    @PostMapping("/planos/{planoId}/encerramento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void encerrarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId) {

        financeiroService.encerrar(usuario.id(), planoId);
    }
}
