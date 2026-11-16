package br.com.compasso.financeiro.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/** Requisição de baixa de cobrança. */
public record CobrancaBaixaRequest(

        @NotNull(message = "A data de recebimento é obrigatória.")
        LocalDate recebidoEm,

        String formaPagamento) {
}