package br.com.compasso.pagina_publica.dto;

import java.math.BigDecimal;
import java.util.Locale;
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
                frequenciaDoContrato(m.getFrequenciaCobrancaPadrao()), m.getDuracaoMinutos(), m.isAtiva());
    }

    /** O banco guarda em minúsculas; o contrato HTTP expõe MENSAL / POR_AULA. */
    private static String frequenciaDoContrato(String valorBanco) {
        return valorBanco == null ? null : valorBanco.toUpperCase(Locale.ROOT);
    }
}
