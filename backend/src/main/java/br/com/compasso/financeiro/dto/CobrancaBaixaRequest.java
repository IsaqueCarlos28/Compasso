package br.com.compasso.financeiro.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Corpo da baixa integral de cobrança (RF25/RN25): registra o recebimento
 * completo e a forma de pagamento opcional. O valor integral é o valor da
 * cobrança; não existe pagamento parcial no MVP.
 */
public record CobrancaBaixaRequest(

        @NotNull(message = "A data do recebimento é obrigatória.")
        LocalDate recebidoEm,

        @Size(max = 40, message = "A forma de pagamento deve ter no máximo 40 caracteres.")
        String formaPagamento) {
}
