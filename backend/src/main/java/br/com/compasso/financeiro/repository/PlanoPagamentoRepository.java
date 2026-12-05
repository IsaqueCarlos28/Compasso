package br.com.compasso.financeiro.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;

import jakarta.persistence.LockModeType;

public interface PlanoPagamentoRepository extends JpaRepository<PlanoPagamento, UUID> {
    /** Consulta sempre limitada ao professor proprietário. */
    Optional<PlanoPagamento> findByIdAndProfessorId(UUID id, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PlanoPagamento p where p.id = :id and p.professorId = :professorId")
    Optional<PlanoPagamento> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);

    Optional<PlanoPagamento> findByAlunoIdAndProfessorIdAndEncerradoEmIsNull(UUID alunoId, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PlanoPagamento p where p.alunoId = :alunoId and p.professorId = :professorId and p.encerradoEm is null")
    Optional<PlanoPagamento> findByAlunoIdAndProfessorIdAndEncerradoEmIsNullForUpdate(@Param("alunoId") UUID alunoId, @Param("professorId") UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PlanoPagamento p where p.alunoId = :alunoId and p.professorId = :professorId and p.modalidadeId = :modalidadeId and p.encerradoEm is null")
    Optional<PlanoPagamento> findByAlunoIdAndProfessorIdAndModalidadeIdAndEncerradoEmIsNullForUpdate(@Param("alunoId") UUID alunoId, @Param("professorId") UUID professorId, @Param("modalidadeId") UUID modalidadeId);

    List<PlanoPagamento> findByAlunoIdAndProfessorId(UUID alunoId, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PlanoPagamento p where p.alunoId = :alunoId and p.professorId = :professorId order by p.id asc")
    List<PlanoPagamento> findByAlunoIdAndProfessorIdForUpdate(@Param("alunoId") UUID alunoId, @Param("professorId") UUID professorId);

    List<PlanoPagamento> findByFrequenciaCobrancaAndEncerradoEmIsNull(PeriodicidadePlano frequenciaCobranca);

    /** Exportação RF44: todos os planos do professor, ativos e encerrados, ordem determinística. */
    @Query("""
            select new br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados(
                p.id, p.professorId, p.alunoId, p.frequenciaCobranca, p.valor,
                p.diaVencimento, p.prazoVencimentoDias, p.inicioEm, p.encerradoEm,
                p.criadoEm, p.atualizadoEm)
            from PlanoPagamento p
            where p.professorId = :professorId
            order by p.id asc
            """)
    List<br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados> listarDadosExportacaoPorProfessorId(
            @Param("professorId") UUID professorId);
}