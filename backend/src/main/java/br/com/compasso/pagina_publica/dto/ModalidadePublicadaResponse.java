package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.PerfilPublicoModalidade;

/** Cópia publicada exposta na consulta pública por slug. */
public record ModalidadePublicadaResponse(
        UUID id,
        String nome,
        String descricao,
        BigDecimal valorReferencia,
        List<String> formatosPublicos,
        Integer duracaoMinutos,
        boolean publicada) {

    public static ModalidadePublicadaResponse publica(PerfilPublicoModalidade modalidade, boolean mostrarValores) {
        BigDecimal valor = mostrarValores ? modalidade.getValorReferencia() : null;
        return new ModalidadePublicadaResponse(
                modalidade.getId(),
                modalidade.getNome(),
                modalidade.getDescricao(),
                valor,
                modalidade.getFormatosPublicos().stream().sorted().toList(),
                modalidade.getDuracaoMinutos(),
                true);
    }
}
