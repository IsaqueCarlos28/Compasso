package br.com.compasso.financeiro.service;

public record InativacaoCobrancasResumo(
        int cobrancasPendentesCancelaveis,
        int cobrancasPagasRelacionadas) {
}
