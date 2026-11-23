package br.com.compasso.aluno.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Projeção de exportação RF44: todos os campos do aluno, incluindo estados históricos. */
public record AlunoExportacaoDados(
        UUID id,
        UUID professorId,
        String nome,
        String telefone,
        String email,
        LocalDate dataNascimento,
        String observacoes,
        String responsavelNome,
        String responsavelContato,
        Instant responsavelInformadoEm,
        boolean ativo,
        Instant inativadoEm,
        Instant anonimizadoEm,
        Instant criadoEm,
        Instant atualizadoEm) {
}
