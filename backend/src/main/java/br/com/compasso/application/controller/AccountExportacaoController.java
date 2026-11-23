package br.com.compasso.application.controller;

import java.nio.charset.StandardCharsets;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.application.dto.ExportacaoContaArquivo;
import br.com.compasso.application.usecase.ExportarContaUseCase;
import br.com.compasso.usuario.dto.ExportacaoContaRequest;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/account")
public class AccountExportacaoController {

    private final ExportarContaUseCase exportarContaUseCase;

    public AccountExportacaoController(ExportarContaUseCase exportarContaUseCase) {
        this.exportarContaUseCase = exportarContaUseCase;
    }

    @PostMapping(value = "/exportacao", consumes = MediaType.APPLICATION_JSON_VALUE, produces = "text/csv")
    public ResponseEntity<byte[]> exportar(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody ExportacaoContaRequest requisicao) {
        ExportacaoContaArquivo arquivo = exportarContaUseCase.exportar(usuario.id(), requisicao.senha());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(arquivo.nomeArquivo()).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(arquivo.conteudo());
    }
}
