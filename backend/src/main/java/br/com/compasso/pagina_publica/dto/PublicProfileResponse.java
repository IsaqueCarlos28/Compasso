package br.com.compasso.pagina_publica.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.PerfilPublico;
import br.com.compasso.professor.entity.Professor;

/** Configuração administrativa do perfil público do professor autenticado. */
public record PublicProfileResponse(
        UUID id,
        String slug,
        String titulo,
        String apresentacao,
        String fotoUrl,
        String whatsappNumero,
        String whatsappMensagem,
        boolean mostrarValores,
        boolean publicado,
        Instant publicadoEm,
        String emailContato,
        String telefoneContato,
        String instagramUrl,
        List<ModalidadePublicaResponse> modalidades) {

    public static PublicProfileResponse de(PerfilPublico perfil, Professor professor,
            List<ModalidadePublicaResponse> modalidades) {
        return new PublicProfileResponse(
                perfil.getId(),
                perfil.getSlug(),
                perfil.getTitulo(),
                perfil.getApresentacao(),
                perfil.getFotoUrl(),
                perfil.getWhatsappNumero(),
                perfil.getWhatsappMensagem(),
                perfil.isMostrarValores(),
                perfil.isPublicado(),
                perfil.getPublicadoEm(),
                professor.getEmailContato(),
                professor.getTelefoneContato(),
                professor.getInstagramUrl(),
                modalidades);
    }
}
