package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.UUID;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;

public record ModalidadeGestaoResponse(
        UUID id,
        String nome,
        String descricao,
        BigDecimal valorReferencia,
        String frequenciaCobrancaPadrao,
        Integer duracaoMinutos,
        boolean ativa) {
    public static ModalidadeGestaoResponse de(ModalidadeAula m) {
        return new ModalidadeGestaoResponse(m.getId(), m.getNome(), m.getDescricao(), m.getValorReferencia(),
                m.getFrequenciaCobrancaPadrao(), m.getDuracaoMinutos(), m.isAtiva());
    }
}
