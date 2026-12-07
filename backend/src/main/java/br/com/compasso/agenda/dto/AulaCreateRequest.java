package br.com.compasso.agenda.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** Criação de aula (modelo V8): vínculo definido por planoId; modalidade derivada da contratação. */
public record AulaCreateRequest(
        @NotNull(message = "O aluno é obrigatório.")
        UUID alunoId,

        /** Contratação ativa (modelo V8). */
        UUID planoId,

        /** Legado; quando planoId for informado, a modalidade é derivada do plano. */
        UUID modalidadeId,

        @NotNull(message = "O início da aula é obrigatório.")
        OffsetDateTime inicioEm,

        @NotNull(message = "O término da aula é obrigatório.")
        OffsetDateTime fimEm,

        String observacoes,

        @Valid
        RepeticaoSemanal repetirSemanalmente) {

    /** Repetição semanal até a data final informada. */
    public record RepeticaoSemanal(
            @NotNull(message = "A data final da repetição é obrigatória.")
            LocalDate ate) {
    }
}
