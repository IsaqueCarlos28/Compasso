package br.com.compasso.financeiro.service;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Prévia de uma cobrança por aula calculada pelo Financeiro. A Agenda usa este
 * contrato público para apresentar valores e vencimentos sem persistir nada.
 */
public record PrevisaoCobrancaAula(
        LocalDate dataAula,
        BigDecimal valor,
        LocalDate vencimentoEm) {
}
