package br.com.compasso.agenda.dto;

import br.com.compasso.agenda.entity.StatusAula;
import jakarta.validation.constraints.NotNull;

/**
 * Registro de dada/falta. O contrato vigente aceita somente {@code DADA} e
 * {@code FALTA}; cancelamento usa a operação específica de cancelamento.
 */
public record AulaStatusPatchRequest(
        @NotNull(message = "O status é obrigatório.")
        StatusAula status) {
}
