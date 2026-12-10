package br.com.compasso.pagina_publica.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;
import jakarta.persistence.LockModeType;

public interface ModalidadeAulaRepository extends JpaRepository<ModalidadeAula, UUID> {

    boolean existsByIdAndProfessorId(UUID id, UUID professorId);

    Optional<ModalidadeAula> findByIdAndProfessorId(UUID id, UUID professorId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from ModalidadeAula m where m.id = :id and m.professorId = :professorId")
    Optional<ModalidadeAula> findByIdAndProfessorIdForUpdate(@Param("id") UUID id, @Param("professorId") UUID professorId);

    List<ModalidadeAula> findByProfessorId(UUID professorId);

    List<ModalidadeAula> findByProfessorIdAndAtivaTrue(UUID professorId);
}
