package br.com.compasso.pagina_publica.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.compasso.pagina_publica.entity.PerfilPublico;

public interface PerfilPublicoRepository extends JpaRepository<PerfilPublico, UUID> {

    Optional<PerfilPublico> findByProfessorId(UUID professorId);

    Optional<PerfilPublico> findBySlug(String slug);

    Optional<PerfilPublico> findBySlugAndPublicadoTrue(String slug);
}
