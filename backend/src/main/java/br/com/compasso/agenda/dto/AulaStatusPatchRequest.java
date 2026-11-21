package br.com.compasso.agenda.dto;

import br.com.compasso.agenda.entity.StatusAula;
import jakarta.validation.constraints.NotNull;

/**
 * Alteração de status da aula. Aceita {@code AGENDADA}, {@code DADA} e
 * {@code FALTA}; cancelamento usa a operação específica de cancelamento.
 */
public record AulaStatusPatchRequest(
        @NotNull(message = "O status é obrigatório.")
        StatusAula status) {
}
