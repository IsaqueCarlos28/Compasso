package br.com.compasso.pagina_publica.dto;

import java.util.HashSet;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonSetter;

import br.com.compasso.shared.jackson.StrictStringDeserializer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * Documento JSON Merge Patch (RFC 7396) de modalidade.
 *
 * <p>Propriedades omitidas preservam o valor atual; propriedades presentes,
 * inclusive com {@code null}, são registradas para que o serviço aplique a
 * regra de atualização ou limpeza de cada campo.</p>
 *
 * <p>Campos textuais aceitam somente string JSON ou {@code null}. Os campos
 * {@code valorReferencia}, {@code duracaoMinutos} e {@code ativa} permanecem
 * como {@link JsonNode} porque a tipagem direta tornaria a entrada mais
 * permissiva do que o contrato atual: o Jackson converteria string em número,
 * truncaria decimal em inteiro e aceitaria {@code "true"}/{@code 1} como
 * booleano. A validação existente no serviço é preservada.</p>
 */
public class ModalidadePatchRequest {

    @JsonDeserialize(using = StrictStringDeserializer.class)
    private String nome;

    @JsonDeserialize(using = StrictStringDeserializer.class)
    private String descricao;

    @JsonDeserialize(using = StrictStringDeserializer.class)
    private String frequenciaCobrancaPadrao;

    private JsonNode valorReferencia;
    private JsonNode duracaoMinutos;
    private JsonNode ativa;

    private final Set<String> camposPresentes = new HashSet<>();

    public boolean possui(String campo) {
        return camposPresentes.contains(campo);
    }

    @JsonSetter("nome")
    public void setNome(String nome) {
        this.nome = nome;
        camposPresentes.add("nome");
    }

    @JsonSetter("descricao")
    public void setDescricao(String descricao) {
        this.descricao = descricao;
        camposPresentes.add("descricao");
    }

    @JsonSetter("frequenciaCobrancaPadrao")
    public void setFrequenciaCobrancaPadrao(String frequenciaCobrancaPadrao) {
        this.frequenciaCobrancaPadrao = frequenciaCobrancaPadrao;
        camposPresentes.add("frequenciaCobrancaPadrao");
    }

    @JsonSetter("valorReferencia")
    public void setValorReferencia(JsonNode valorReferencia) {
        this.valorReferencia = valorReferencia;
        camposPresentes.add("valorReferencia");
    }

    @JsonSetter("duracaoMinutos")
    public void setDuracaoMinutos(JsonNode duracaoMinutos) {
        this.duracaoMinutos = duracaoMinutos;
        camposPresentes.add("duracaoMinutos");
    }

    @JsonSetter("ativa")
    public void setAtiva(JsonNode ativa) {
        this.ativa = ativa;
        camposPresentes.add("ativa");
    }

    public String getNome() {
        return nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public String getFrequenciaCobrancaPadrao() {
        return frequenciaCobrancaPadrao;
    }

    public JsonNode getValorReferencia() {
        return valorReferencia;
    }

    public JsonNode getDuracaoMinutos() {
        return duracaoMinutos;
    }

    public JsonNode getAtiva() {
        return ativa;
    }
}
