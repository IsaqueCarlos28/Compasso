package br.com.compasso.pagina_publica.dto;

import java.util.List;

import br.com.compasso.shared.normalization.EmailNormalizer;
import br.com.compasso.shared.normalization.TelefoneNormalizer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Snapshot completo aprovado para publicação do perfil público. */
@JsonDeserialize(using = PublicProfilePublicationRequestDeserializer.class)
public record PublicProfilePublicationRequest(
        @NotBlank(message = "O slug é obrigatório.")
        @Size(max = 120, message = "O slug deve ter no máximo 120 caracteres.")
        String slug,

        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String titulo,

        String apresentacao,

        @Size(max = 20, message = "O número de WhatsApp deve ter no máximo 20 caracteres.")
        @Pattern(regexp = "^[0-9]+$", message = "O número de WhatsApp deve conter apenas dígitos.")
        String whatsappNumero,

        @Size(max = 500, message = "A mensagem de WhatsApp deve ter no máximo 500 caracteres.")
        String whatsappMensagem,

        @NotNull(message = "A configuração de exibição de valores é obrigatória.")
        Boolean mostrarValores,

        @Email(message = "Informe um endereço de e-mail de contato válido.")
        @Size(max = 254, message = "O e-mail de contato deve ter no máximo 254 caracteres.")
        String emailContato,

        @Size(max = 30, message = "O telefone de contato deve ter no máximo 30 caracteres.")
        String telefoneContato,

        @Size(max = 500, message = "A URL do Instagram deve ter no máximo 500 caracteres.")
        String instagramUrl,

        @NotNull(message = "A lista de modalidades é obrigatória.")
        List<@Valid @NotNull(message = "A modalidade não pode ser nula.") ModalidadePublicacaoRequest> modalidades) {

    /**
     * Normaliza antes do Bean Validation. Apresentação é texto livre e não é
     * alterada. O deserializer próprio constrói o record pelo construtor
     * canônico, portanto este bloco também se aplica a ele.
     */
    public PublicProfilePublicationRequest {
        slug = TextoNormalizer.aparar(slug);
        titulo = TextoNormalizer.aparar(titulo);
        whatsappNumero = TelefoneNormalizer.normalizar(whatsappNumero);
        whatsappMensagem = TextoNormalizer.aparar(whatsappMensagem);
        emailContato = EmailNormalizer.normalizar(emailContato);
        telefoneContato = TelefoneNormalizer.normalizar(telefoneContato);
        instagramUrl = TextoNormalizer.aparar(instagramUrl);
    }
}
