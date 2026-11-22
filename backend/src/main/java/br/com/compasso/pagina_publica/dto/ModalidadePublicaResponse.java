package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;

/** Representação de modalidade no contrato administrativo/público. */
public record ModalidadePublicaResponse(
        UUID id,
        String nome,
        String formato,
        String descricao,
        BigDecimal valor,
        Instant valorAtualizadoEm,
        Integer duracaoMinutos,
        boolean publicada) {

    public static ModalidadePublicaResponse de(ModalidadeAula modalidade, boolean mostrarValores) {
        return new ModalidadePublicaResponse(
                modalidade.getId(),
                modalidade.getNome(),
                modalidade.getFormato() == null ? null : modalidade.getFormato().toUpperCase(Locale.ROOT),
                modalidade.getDescricao(),
                mostrarValores ? modalidade.getValor() : null,
                mostrarValores ? modalidade.getValorAtualizadoEm() : null,
                modalidade.getDuracaoMinutos(),
                modalidade.isPublicada());
    }
}
