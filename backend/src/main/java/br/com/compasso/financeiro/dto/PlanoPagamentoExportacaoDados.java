package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.financeiro.entity.PeriodicidadePlano;

/** Proje??o de exporta??o RF44: plano de pagamento, ativo ou encerrado. */
public record PlanoPagamentoExportacaoDados(
        UUID id,
        UUID professorId,
        UUID alunoId,
        PeriodicidadePlano frequenciaCobranca,
        BigDecimal valor,
        Integer diaVencimento,
        Integer prazoVencimentoDias,
        LocalDate inicioEm,
        LocalDate encerradoEm,
        Instant criadoEm,
        Instant atualizadoEm) {
}
