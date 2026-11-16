package br.com.compasso.financeiro.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.compasso.financeiro.entity.PlanoPagamento;

public interface PlanoPagamentoRepository extends JpaRepository<PlanoPagamento, UUID> {

    /** Consulta sempre limitada ao professor proprietário. */
    Optional<PlanoPagamento> findByIdAndProfessorId(UUID id, UUID professorId);

    Optional<PlanoPagamento> findByAlunoIdAndProfessorIdAndEncerradoEmIsNull(UUID alunoId, UUID professorId);

    List<PlanoPagamento> findByAlunoIdAndProfessorId(UUID alunoId, UUID professorId);
}
