package br.com.compasso.pagina_publica.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;

public interface ModalidadeAulaRepository extends JpaRepository<ModalidadeAula, UUID> {

    boolean existsByIdAndProfessorId(UUID id, UUID professorId);

    Optional<ModalidadeAula> findByIdAndProfessorId(UUID id, UUID professorId);

    List<ModalidadeAula> findByProfessorId(UUID professorId);

    List<ModalidadeAula> findByProfessorIdAndAtivaTrue(UUID professorId);
}
