package br.com.compasso.financeiro.dto;

import jakarta.validation.constraints.NotBlank;

/** Confirmação de senha exigida pela exportação mensal de cobranças (RF39). */
public record CobrancaExportacaoRequest(

        @NotBlank(message = "A senha é obrigatória.")
        String senha) {
}
