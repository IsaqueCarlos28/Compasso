package br.com.compasso.pagina_publica.dto;

import java.util.List;

import br.com.compasso.pagina_publica.entity.PerfilPublico;
import br.com.compasso.professor.entity.Professor;

/** Representação pública da página do professor por slug. */
public record PublicPageResponse(
        String nome,
        String razaoSocial,
        String cnpj,
        String titulo,
        String apresentacao,
        String fotoUrl,
        List<ModalidadePublicadaResponse> modalidades,
        boolean mostrarValores,
        boolean publicado,
        String emailContato,
        String telefoneContato,
        String instagramUrl,
        String whatsappNumero,
        String whatsappMensagem) {

    public static PublicPageResponse de(PerfilPublico perfil, Professor professor,
            List<ModalidadePublicadaResponse> modalidades) {
        return new PublicPageResponse(
                professor.getNome(),
                professor.getRazaoSocial(),
                professor.getCnpj(),
                perfil.getTitulo(),
                perfil.getApresentacao(),
                perfil.getFotoUrl(),
                modalidades,
                perfil.isMostrarValores(),
                true,
                professor.getEmailContato(),
                professor.getTelefoneContato(),
                professor.getInstagramUrl(),
                perfil.getWhatsappNumero(),
                perfil.getWhatsappMensagem());
    }
}
