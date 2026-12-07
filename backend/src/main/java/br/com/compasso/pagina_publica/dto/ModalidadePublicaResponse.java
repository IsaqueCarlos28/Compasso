package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.PerfilPublicoModalidade;

/** Representação administrativa de cópia independente da página pública. */
public record ModalidadePublicaResponse(
        UUID id,
        String nome,
        String descricao,
        BigDecimal valorReferencia,
        List<String> formatosPublicos,
        Integer duracaoMinutos,
        boolean publicada) {

    public static ModalidadePublicaResponse administrativa(PerfilPublicoModalidade modalidade) {
        return new ModalidadePublicaResponse(
                modalidade.getId(),
                modalidade.getNome(),
                modalidade.getDescricao(),
                modalidade.getValorReferencia(),
                modalidade.getFormatosPublicos().stream().sorted().toList(),
                modalidade.getDuracaoMinutos(),
                modalidade.isPublicada());
    }
}
