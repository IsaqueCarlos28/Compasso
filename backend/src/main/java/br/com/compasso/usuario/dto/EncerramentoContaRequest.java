package br.com.compasso.usuario.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** Confirmação explícita e reautenticação para encerramento da conta (RF44). */
public record EncerramentoContaRequest(
        @NotBlank(message = "A senha é obrigatória.")
        String senha,

        @NotNull(message = "A confirmação é obrigatória.")
        @AssertTrue(message = "A confirmação é obrigatória.")
        Boolean confirmar) {
}
