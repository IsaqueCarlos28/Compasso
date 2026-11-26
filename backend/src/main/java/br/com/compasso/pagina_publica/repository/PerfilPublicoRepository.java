package br.com.compasso.pagina_publica.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.pagina_publica.entity.PerfilPublico;

public interface PerfilPublicoRepository extends JpaRepository<PerfilPublico, UUID> {

    Optional<PerfilPublico> findByProfessorId(UUID professorId);

    Optional<PerfilPublico> findBySlug(String slug);

    Optional<PerfilPublico> findBySlugAndPublicadoTrue(String slug);

    @Modifying(flushAutomatically = true)
    @Query("delete from PerfilPublico p where p.professorId = :professorId")
    int deleteByProfessorId(@Param("professorId") UUID professorId);
}
