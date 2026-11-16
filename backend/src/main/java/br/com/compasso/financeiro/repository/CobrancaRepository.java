package br.com.compasso.financeiro.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import br.com.compasso.financeiro.entity.Cobranca;

public interface CobrancaRepository extends JpaRepository<Cobranca, UUID>, JpaSpecificationExecutor<Cobranca> {

    boolean existsByPlanoId(UUID planoId);

    Optional<Cobranca> findByIdAndProfessorId(UUID id, UUID professorId);
}
