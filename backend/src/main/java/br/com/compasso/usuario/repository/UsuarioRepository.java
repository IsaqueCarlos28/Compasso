package br.com.compasso.usuario.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.usuario.entity.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    Optional<Usuario> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Exportação RF44: apenas e-mail de acesso, sem carregar entidade com senhaHash. */
    @Query("select u.email from Usuario u where u.id = :id")
    Optional<String> findEmailById(@Param("id") UUID id);
}
