package br.com.compasso.application.controller;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.aluno.dto.InativacaoPreviaResponse;
import br.com.compasso.aluno.dto.InativacaoResultadoResponse;
import br.com.compasso.application.usecase.InativarAlunoUseCase;
import br.com.compasso.usuario.security.UsuarioAutenticado;

@RestController
@RequestMapping("/api/v1/alunos/{alunoId}")
public class AlunoInativacaoController {

    private final InativarAlunoUseCase inativarAlunoUseCase;

    public AlunoInativacaoController(InativarAlunoUseCase inativarAlunoUseCase) {
        this.inativarAlunoUseCase = inativarAlunoUseCase;
    }

    @GetMapping("/inativacao/previa")
    public InativacaoPreviaResponse previa(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId) {
        return inativarAlunoUseCase.previa(usuario.id(), alunoId);
    }

    @PostMapping("/inativacao")
    public InativacaoResultadoResponse inativar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId) {
        return inativarAlunoUseCase.inativar(usuario.id(), alunoId);
    }
}
