package br.com.compasso.agenda.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.agenda.entity.StatusAula;

/** Impacto financeiro do cancelamento, calculado sem mutação. */
public record CancelamentoPreviaResponse(
        UUID aulaId,
        StatusAula status,
        CobrancaPrevia cobranca) {

    public record CobrancaPrevia(
            String status,
            BigDecimal valor,
            LocalDate vencimentoEm) {
    }
}
