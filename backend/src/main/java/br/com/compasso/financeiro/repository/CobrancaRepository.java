package br.com.compasso.financeiro.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.financeiro.entity.Cobranca;

import jakarta.persistence.LockModeType;

public interface CobrancaRepository extends JpaRepository<Cobranca, UUID>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Cobranca> {

    boolean existsByPlanoId(UUID planoId);

    boolean existsByPlanoIdAndPeriodoInicio(UUID planoId, LocalDate periodoInicio);

    boolean existsByAulaId(UUID aulaId);

    Optional<Cobranca> findByIdAndProfessorId(UUID id, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cobranca c where c.id = :id and c.professorId = :professorId")
    Optional<Cobranca> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);

    List<Cobranca> findByProfessorId(UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Cobranca c where c.professorId = :professorId")
    List<Cobranca> findByProfessorIdForUpdate(@Param("professorId") UUID professorId);

    @Query(value = "SELECT c FROM Cobranca c WHERE c.professorId = :professorId AND c.status = :status")
    List<Cobranca> findByProfessorIdAndStatus(@Param("professorId") UUID professorId, @Param("status") String status);

    @Query("SELECT c FROM Cobranca c WHERE c.professorId = :professorId AND c.status = br.com.compasso.financeiro.entity.CobrancaStatus.PAGO AND c.dataPagamento >= :inicioMes AND c.dataPagamento <= :fimMes")
    List<Cobranca> buscarPagasPorMes(@Param("professorId") UUID professorId, @Param("inicioMes") LocalDate inicioMes, @Param("fimMes") LocalDate fimMes);
}