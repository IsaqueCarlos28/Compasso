package br.com.compasso.agenda.repository;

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
     * Bloqueia a linha da aula para operações que alteram horário/status. A
     * aplicação adquire antes o bloqueio do plano quando houver cobrança
     * relacionada, respeitando a ordem plano → aula → cobrança.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Aula a where a.id = :id and a.professorId = :professorId")
    Optional<Aula> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);
}
