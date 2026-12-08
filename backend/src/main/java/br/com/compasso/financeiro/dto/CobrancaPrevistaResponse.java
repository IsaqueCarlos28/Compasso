package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Cobrança mensal prevista (ainda não gerada), conforme o schema {@code CobrancaPrevista} do contrato. */
public record CobrancaPrevistaResponse(
        LocalDate periodoInicio,
        LocalDate periodoFim,
        LocalDate vencimentoEm,
        BigDecimal valor) {
}
