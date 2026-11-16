package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;

/** Representação de cobrança conforme o schema {@code Cobranca} do contrato. */
public record CobrancaResponse(
        UUID id,
        UUID alunoId,
        UUID planoId,
        UUID aulaId,
        BigDecimal valor,
        LocalDate periodoInicio,
        LocalDate periodoFim,
        LocalDate vencimentoEm,
        CobrancaStatus status,
        LocalDate recebidoEm,
        String formaPagamento) {

    public static CobrancaResponse de(Cobranca cobranca) {
        return new CobrancaResponse(
                cobranca.getId(),
                cobranca.getAlunoId(),
                cobranca.getPlanoId(),
                cobranca.getAulaId(),
                cobranca.getValor(),
                cobranca.getPeriodoInicio(),
                cobranca.getPeriodoFim(),
                cobranca.getVencimentoEm(),
                cobranca.getStatus(),
                cobranca.getDataPagamento(),
                cobranca.getFormaPagamento());
    }
}
