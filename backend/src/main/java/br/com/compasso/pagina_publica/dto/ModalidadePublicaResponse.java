package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;

/** Representação administrativa de modalidade do perfil público (D-015). */
public record ModalidadePublicaResponse(
        UUID id,
        String nome,
        String formato,
        String descricao,
        BigDecimal valor,
        Instant valorAtualizadoEm,
        Integer duracaoMinutos,
        boolean publicada) {

    public static ModalidadePublicaResponse administrativa(ModalidadeAula modalidade) {
        return new ModalidadePublicaResponse(
                modalidade.getId(),
                modalidade.getNome(),
                modalidade.getFormato() == null ? null : modalidade.getFormato().toUpperCase(Locale.ROOT),
                modalidade.getDescricao(),
                modalidade.getValor(),
                modalidade.getValorAtualizadoEm(),
                modalidade.getDuracaoMinutos(),
                modalidade.isPublicada());
    }
}
