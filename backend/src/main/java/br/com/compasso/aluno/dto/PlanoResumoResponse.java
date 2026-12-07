package br.com.compasso.aluno.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record PlanoResumoResponse(
        UUID planoId,
        UUID modalidadeId,
        String modalidadeNome,
        String frequenciaCobranca,
        BigDecimal valor,
        String status,
        LocalDate encerradoEm) {
}
