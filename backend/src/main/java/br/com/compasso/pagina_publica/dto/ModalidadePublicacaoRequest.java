package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Item do snapshot de modalidades na publicação do perfil público (cópia independente). */
@JsonDeserialize(using = ModalidadePublicacaoRequestDeserializer.class)
public record ModalidadePublicacaoRequest(
        UUID id,

        @NotBlank(message = "O nome da modalidade é obrigatório.")
        @Size(max = 100, message = "O nome da modalidade deve ter no máximo 100 caracteres.")
        String nome,

        @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres.")
        String descricao,

        @DecimalMin(value = "0", inclusive = true, message = "O valor da modalidade não pode ser negativo.")
        @Digits(integer = 8, fraction = 2, message = "O valor da modalidade deve ter no máximo 8 dígitos inteiros e 2 casas decimais.")
        BigDecimal valorReferencia,

        @NotNull(message = "Os formatos públicos são obrigatórios.")
        List<String> formatosPublicos,

        @Min(value = 1, message = "A duração da modalidade deve ser maior que zero.")
        @Max(value = 32767, message = "A duração da modalidade deve ser no máximo 32767 minutos.")
        Integer duracaoMinutos,

        @NotNull(message = "O estado de publicação da modalidade é obrigatório.")
        Boolean publicada) {

    /**
     * Aplica-se também ao caminho com deserializer próprio: o deserializer
     * constrói o record pelo construtor canônico, que executa este bloco.
     */
    public ModalidadePublicacaoRequest {
        nome = TextoNormalizer.aparar(nome);
        descricao = TextoNormalizer.aparar(descricao);
    }
}
