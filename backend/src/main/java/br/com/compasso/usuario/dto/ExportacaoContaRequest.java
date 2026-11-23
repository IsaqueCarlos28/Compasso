package br.com.compasso.usuario.dto;

import jakarta.validation.constraints.NotBlank;

/** Reautenticação exigida para exportação da conta (RF44). */
public record ExportacaoContaRequest(
        @NotBlank(message = "A senha é obrigatória.")
        String senha) {
}
