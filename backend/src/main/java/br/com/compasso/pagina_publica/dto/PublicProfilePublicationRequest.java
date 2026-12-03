package br.com.compasso.pagina_publica.dto;

import java.util.List;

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

        /**
         * URL pública da foto de perfil.
         *
         * TODO(storage): este contrato já aceita a URL retornada pelo storage. O upload
         * binário e as credenciais externas ficam para a etapa de integração; manter o
         * campo opcional e nunca trafegar segredos neste JSON.
         */
        @Size(max = 1000, message = "A URL da foto deve ter no máximo 1000 caracteres.")
        String fotoUrl,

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
}
