package br.com.compasso.financeiro.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.compasso.financeiro.entity.Cobranca;

public interface CobrancaRepository extends JpaRepository<Cobranca, UUID> {

    boolean existsByPlanoId(UUID planoId);
}
