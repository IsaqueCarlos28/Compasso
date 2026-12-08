package br.com.compasso.financeiro.dto;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import br.com.compasso.shared.normalization.TextoNormalizer;
import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.annotation.JsonDeserialize;

import java.time.LocalDate;

/** Requisição de baixa de cobrança. */
public record CobrancaBaixaRequest(

        @NotNull(message = "A data de recebimento é obrigatória.")
        LocalDate recebidoEm,

        @JsonDeserialize(using = StrictStringDeserializer.class)
        @jakarta.validation.constraints.Size(max = 30, message = "A forma de pagamento deve ter no máximo 30 caracteres.")
        String formaPagamento) {

    /** Apara a forma de pagamento antes do Bean Validation. */
    public CobrancaBaixaRequest {
        formaPagamento = TextoNormalizer.aparar(formaPagamento);
    }
}