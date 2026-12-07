package br.com.compasso.agenda.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.agenda.entity.Aula;
import jakarta.persistence.LockModeType;

public interface AulaRepository extends JpaRepository<Aula, UUID>, JpaSpecificationExecutor<Aula> {

    /** Consulta sempre limitada ao professor proprietário. */
    Optional<Aula> findByIdAndProfessorId(UUID id, UUID professorId);

    /**
     * Verifica se o professor possui alguma aula registrada, sem carregar
     * entidades nem aplicar janela de datas. Usado pelo onboarding para
     * reconhecer aulas passadas, atuais e futuras.
     */
    boolean existsByProfessorId(UUID professorId);

    /**
     * Consulta somente o aluno vinculado, sem carregar a entidade Aula no contexto
     * de persistência antes da aquisição dos bloqueios. Usado para respeitar a
     * ordem plano → aula e evitar validar estado com uma entidade obsoleta.
     */
    @Query("select a.alunoId from Aula a where a.id = :id and a.professorId = :professorId")
    Optional<UUID> findAlunoIdByIdAndProfessorId(@Param("id") UUID id, @Param("professorId") UUID professorId);

    /**
     * Bloqueia a linha da aula para operações que alteram horário/status. A
     * aplicação adquire antes o bloqueio do plano quando houver cobrança
     * relacionada, respeitando a ordem plano → aula → cobrança.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Aula a where a.id = :id and a.professorId = :professorId")
    Optional<Aula> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);

    @Query("""
            select a from Aula a
            where a.professorId = :professorId
              and a.alunoId = :alunoId
              and a.status = br.com.compasso.agenda.entity.StatusAula.AGENDADA
              and a.inicioEm >= :agora
            order by a.inicioEm asc, a.id asc
            """)
    List<Aula> findFuturasAgendadasByAluno(@Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId,
            @Param("agora") Instant agora);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select a from Aula a
            where a.professorId = :professorId
              and a.alunoId = :alunoId
              and a.status = br.com.compasso.agenda.entity.StatusAula.AGENDADA
              and a.inicioEm >= :agora
            order by a.inicioEm asc, a.id asc
            """)
    List<Aula> findFuturasAgendadasByAlunoForUpdate(@Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId,
            @Param("agora") Instant agora);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select a from Aula a
            where a.professorId = :professorId
              and a.alunoId = :alunoId
            order by a.id asc
            """)
    List<Aula> findByProfessorIdAndAlunoIdForUpdate(@Param("professorId") UUID professorId,
            @Param("alunoId") UUID alunoId);

    long countByProfessorIdAndAlunoId(UUID professorId, UUID alunoId);

    @Query("""
            select (count(a) > 0) from Aula a
            where a.professorId = :professorId
              and a.status <> br.com.compasso.agenda.entity.StatusAula.CANCELADA
              and (:excluirAulaId is null or a.id <> :excluirAulaId)
              and a.inicioEm < :fim
              and a.fimEm > :inicio
            """)
    boolean existeSobreposicao(@Param("professorId") UUID professorId,
            @Param("excluirAulaId") UUID excluirAulaId,
            @Param("inicio") Instant inicio,
            @Param("fim") Instant fim);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select a.id from Aula a
            where a.professorId = :professorId
              and a.status <> br.com.compasso.agenda.entity.StatusAula.CANCELADA
              and (:excluirAulaId is null or a.id <> :excluirAulaId)
              and a.inicioEm < :fim
              and a.fimEm > :inicio
            """)
    List<UUID> findIdsSobrepostosForUpdate(@Param("professorId") UUID professorId,
            @Param("excluirAulaId") UUID excluirAulaId,
            @Param("inicio") Instant inicio,
            @Param("fim") Instant fim);

    @Query("""
            select (count(a) > 0) from Aula a
            where a.planoId = :planoId
              and a.professorId = :professorId
              and a.status <> br.com.compasso.agenda.entity.StatusAula.CANCELADA
              and a.inicioEm > :agora
            """)
    boolean existsFuturaNaoCanceladaByPlanoId(@Param("professorId") UUID professorId,
            @Param("planoId") UUID planoId, @Param("agora") java.time.Instant agora);
}
