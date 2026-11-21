package br.com.compasso.agenda.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class StatusAulaConverter implements AttributeConverter<StatusAula, String> {

    @Override
    public String convertToDatabaseColumn(StatusAula atributo) {
        return atributo == null ? null : atributo.valorBanco();
    }

    @Override
    public StatusAula convertToEntityAttribute(String valor) {
        return valor == null ? null : StatusAula.deValorBanco(valor);
    }
}
