package br.com.compasso.agenda.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

/** Resultado da prévia de criação, sem efeitos colaterais. */
public record AulaCreationPreviewResponse(
        int totalAulas,
        int totalCobrancasPrevistas,
        List<CobrancaPrevista> cobrancasPrevistas) {

    public record CobrancaPrevista(
            OffsetDateTime inicioEm,
            BigDecimal valor,
            LocalDate vencimentoEm) {
    }
}
