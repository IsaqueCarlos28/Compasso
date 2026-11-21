package br.com.compasso.agenda.dto;

import java.time.OffsetDateTime;

import jakarta.validation.constraints.NotNull;

/** Corpo de remarcação conforme o contrato: move a mesma aula. */
public record RemarcacaoRequest(
        @NotNull(message = "O novo início da aula é obrigatório.")
        OffsetDateTime inicioEm,

        @NotNull(message = "O novo término da aula é obrigatório.")
        OffsetDateTime fimEm) {
}
