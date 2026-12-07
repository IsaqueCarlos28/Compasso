package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;

/** Representação de contratação/plano conforme contrato V8. */
public record PlanoResponse(
        UUID id,
        UUID alunoId,
        UUID modalidadeId,
        PeriodicidadePlano frequenciaCobranca,
        BigDecimal valor,
        Integer duracaoMinutos,
        LocalDate inicioEm,
        Integer diaVencimento,
        Integer prazoVencimentoDias,
        String status,
        LocalDate encerradoEm) {

    public static PlanoResponse de(PlanoPagamento plano) {
        return new PlanoResponse(
                plano.getId(),
                plano.getAlunoId(),
                plano.getModalidadeId(),
                plano.getFrequenciaCobranca(),
                plano.getValor(),
                plano.getDuracaoMinutos(),
                plano.getInicioEm(),
                plano.getDiaVencimento(),
                plano.getPrazoVencimentoDias(),
                plano.isAtivo() ? "ATIVO" : "ENCERRADO",
                plano.getEncerradoEm());
    }
}
