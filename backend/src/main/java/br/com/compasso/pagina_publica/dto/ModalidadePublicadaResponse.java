package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;

/** Modalidade publicada exposta na consulta pública por slug. */
public record ModalidadePublicadaResponse(
        UUID id,
        String nome,
        String formato,
        String descricao,
        BigDecimal valor,
        Instant valorAtualizadoEm,
        Integer duracaoMinutos,
        boolean publicada) {

    public static ModalidadePublicadaResponse publica(ModalidadeAula modalidade, boolean mostrarValores) {
        BigDecimal valor = mostrarValores ? modalidade.getValor() : null;
        Instant valorAtualizadoEm = mostrarValores ? modalidade.getValorAtualizadoEm() : null;
        return new ModalidadePublicadaResponse(
                modalidade.getId(),
                modalidade.getNome(),
                modalidade.getFormato() == null ? null : modalidade.getFormato().toUpperCase(Locale.ROOT),
                modalidade.getDescricao(),
                valor,
                valorAtualizadoEm,
                modalidade.getDuracaoMinutos(),
                true);
    }
}
