package br.com.compasso.pagina_publica.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.compasso.pagina_publica.entity.PerfilPublicoModalidade;

public interface PerfilPublicoModalidadeRepository extends JpaRepository<PerfilPublicoModalidade, UUID> {
    List<PerfilPublicoModalidade> findByPerfilId(UUID perfilId);
    List<PerfilPublicoModalidade> findByPerfilIdAndPublicadaTrue(UUID perfilId);
}
