package br.com.compasso.aluno.dto;

public record InativacaoPreviaResponse(
        int aulasFuturas,
        int cobrancasPendentesCancelaveis,
        int cobrancasPagasRelacionadas) {
}
