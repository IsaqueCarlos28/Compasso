package br.com.compasso.financeiro.service;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Resumo de cobrança ativa vinculada a uma aula. {@code status} usa os nomes
 * públicos {@code PENDENTE}, {@code PAGO} ou {@code CANCELADO}.
 */
public record CobrancaAulaResumo(
        String status,
        BigDecimal valor,
        LocalDate vencimentoEm) {
}
