package br.com.compasso.aluno.dto;

import java.util.UUID;

public record InativacaoResultadoResponse(
        UUID alunoId,
        int aulasCanceladas,
        int cobrancasCanceladas) {
}
