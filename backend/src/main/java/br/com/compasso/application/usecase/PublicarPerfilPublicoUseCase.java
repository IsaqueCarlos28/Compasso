package br.com.compasso.application.usecase;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.dto.PublicProfilePublicationRequest;
import br.com.compasso.pagina_publica.dto.PublicProfileResponse;
import br.com.compasso.pagina_publica.service.PerfilPublicoService;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.usuario.security.UsuarioAutenticado;

/**
 * Publica o snapshot completo do perfil público. A operação é atômica: perfil,
 * modalidades e canais públicos do professor são persistidos na mesma transação.
 */
@Service
public class PublicarPerfilPublicoUseCase {

    private final PerfilPublicoService perfilPublicoService;
    private final ProfessorService professorService;

    public PublicarPerfilPublicoUseCase(PerfilPublicoService perfilPublicoService,
            ProfessorService professorService) {
        this.perfilPublicoService = perfilPublicoService;
        this.professorService = professorService;
    }

    @Transactional
    public PublicProfileResponse publicar(UsuarioAutenticado usuario, PublicProfilePublicationRequest request) {
        professorService.atualizarCanaisPublicos(
                usuario.id(),
                normalizarOpcional(request.emailContato()),
                normalizarOpcional(request.telefoneContato()),
                normalizarOpcional(request.instagramUrl()));
        return perfilPublicoService.publicar(usuario.id(), request);
    }

    private String normalizarOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String normalizado = valor.trim();
        return normalizado.isEmpty() ? null : normalizado;
    }
}
