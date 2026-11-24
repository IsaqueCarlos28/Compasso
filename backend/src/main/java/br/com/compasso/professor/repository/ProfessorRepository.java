package br.com.compasso.professor.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.professor.entity.Professor;

public interface ProfessorRepository extends JpaRepository<Professor, UUID> {

    Optional<Professor> findByIdUsuario(UUID idUsuario);

    boolean existsByCnpj(String cnpj);

    /** Exportação RF44: dados cadastrais do professor, sem entidade JPA. */
    @Query("""
            select new br.com.compasso.professor.dto.ProfessorExportacaoDados(
                p.id, p.idUsuario, p.nome, p.razaoSocial, p.cnpj, p.emailContato,
                p.telefoneContato, p.instagramUrl, p.criadoEm, p.atualizadoEm)
            from Professor p
            where p.idUsuario = :idUsuario
            """)
    Optional<br.com.compasso.professor.dto.ProfessorExportacaoDados> buscarDadosExportacaoPorUsuarioId(
            @Param("idUsuario") UUID idUsuario);

    @Query("""
            select case when count(u) > 0 then true else false end
            from Usuario u
            join Professor p on p.idUsuario = u.id
            where p.id = :professorId and u.encerradaEm is not null
            """)
    boolean isContaEncerradaPorProfessorId(@Param("professorId") UUID professorId);
}
