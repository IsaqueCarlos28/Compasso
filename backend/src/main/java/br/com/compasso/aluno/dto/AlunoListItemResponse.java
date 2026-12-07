package br.com.compasso.aluno.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.compasso.aluno.entity.Aluno;

/** Item de listagem administrativa de alunos, com resumos calculados no backend. */
public record AlunoListItemResponse(
        UUID id,
        String nome,
        String telefone,
        String email,
        LocalDate dataNascimento,
        String observacoes,
        ResponsavelLegalResponse responsavelLegal,
        boolean ativo,
        List<PlanoResumoResponse> planosResumo,
        PendenciasResumoResponse pendenciasResumo) {

    public static AlunoListItemResponse de(Aluno aluno, List<PlanoResumoResponse> planosResumo,
            PendenciasResumoResponse pendenciasResumo) {
        ResponsavelLegalResponse responsavel = aluno.getResponsavelNome() == null
                ? null
                : new ResponsavelLegalResponse(aluno.getResponsavelNome(), aluno.getResponsavelContato());
        return new AlunoListItemResponse(
                aluno.getId(),
                aluno.getNome(),
                aluno.getTelefone(),
                aluno.getEmail(),
                aluno.getDataNascimento(),
                aluno.getObservacoes(),
                responsavel,
                aluno.isAtivo(),
                planosResumo,
                pendenciasResumo);
    }
}
