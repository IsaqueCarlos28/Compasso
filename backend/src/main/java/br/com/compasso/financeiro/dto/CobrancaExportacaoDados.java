package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.financeiro.entity.CobrancaStatus;

/** Projeção de exportação RF44: cobrança com status persistido, sem situação derivada. */
public record CobrancaExportacaoDados(
        UUID id,
        UUID professorId,
        UUID alunoId,
        UUID planoId,
        UUID aulaId,
        BigDecimal valor,
        LocalDate vencimentoEm,
        LocalDate periodoInicio,
        LocalDate periodoFim,
        LocalDate dataPagamento,
        CobrancaStatus status,
        String formaPagamento,
        String descricao,
        Instant criadoEm,
        Instant atualizadoEm) {
}
