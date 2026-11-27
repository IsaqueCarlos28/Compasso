package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;

/**
 * Resumo financeiro mensal do professor autenticado.
 *
 * <p>O total recebido considera cobranças pagas cuja data efetiva de recebimento esteja no mês.
 * A distribuição considera cobranças com vencimento no mês, por situação atual, excluindo canceladas.
 * O indicador de atraso considera todas as cobranças atualmente em atraso, sem recorte mensal.
 */
public record CobrancaResumoMensalResponse(
        String mes,
        BigDecimal totalRecebido,
        DistribuicaoVencimentoResumo distribuicaoVencimento,
        long quantidadeCobrancasEmAtraso) {

    public record DistribuicaoVencimentoResumo(
            SituacaoQuantidadeValor pago,
            SituacaoQuantidadeValor pendente,
            SituacaoQuantidadeValor emAtraso) {
    }

    public record SituacaoQuantidadeValor(
            long quantidade,
            BigDecimal valorTotal) {
    }
}
