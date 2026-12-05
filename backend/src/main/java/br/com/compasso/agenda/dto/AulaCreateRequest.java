package br.com.compasso.agenda.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** Cria??o de aula (modelo V8): v?nculo definido por planoId; modalidade derivada da contrata??o. */
public record AulaCreateRequest(
        @NotNull(message = "O aluno ? obrigat?rio.")
        UUID alunoId,

        /** Contrata??o ativa (modelo V8). */
        UUID planoId,

        /** Legado; quando planoId for informado, a modalidade ? derivada do plano. */
        UUID modalidadeId,

        @NotNull(message = "O in?cio da aula ? obrigat?rio.")
        OffsetDateTime inicioEm,

        @NotNull(message = "O t?rmino da aula ? obrigat?rio.")
        OffsetDateTime fimEm,

        String observacoes,

        @Valid
        RepeticaoSemanal repetirSemanalmente) {

    /** Repeti??o semanal at? a data final informada. */
    public record RepeticaoSemanal(
            @NotNull(message = "A data final da repeti??o ? obrigat?ria.")
            LocalDate ate) {
    }
}
