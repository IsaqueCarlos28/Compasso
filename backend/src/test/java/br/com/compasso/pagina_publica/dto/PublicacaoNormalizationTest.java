package br.com.compasso.pagina_publica.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Normalização dos DTOs da página pública antes do Bean Validation. */
class PublicacaoNormalizationTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void modalidadeDeCatalogoNormalizaNomeEDescricao() throws Exception {
        ModalidadeCreateRequest requisicao = MAPPER.readValue("""
                { "nome": "  Violão iniciante  ", "descricao": "  repertório popular  ",
                  "valorReferencia": 120.00, "frequenciaCobrancaPadrao": "MENSAL", "duracaoMinutos": 60 }
                """, ModalidadeCreateRequest.class);

        assertThat(requisicao.nome()).isEqualTo("Violão iniciante");
        assertThat(requisicao.descricao()).isEqualTo("repertório popular");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void modalidadeDePublicacaoNormalizaNomeEDescricao() throws Exception {
        ModalidadePublicacaoRequest requisicao = MAPPER.readValue("""
                { "id": null, "nome": "  Violão  ", "descricao": "  descrição  ",
                  "valorReferencia": 100.00, "formatosPublicos": ["PARTICULAR"],
                  "duracaoMinutos": 60, "publicada": true }
                """, ModalidadePublicacaoRequest.class);

        assertThat(requisicao.nome()).isEqualTo("Violão");
        assertThat(requisicao.descricao()).isEqualTo("descrição");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void publicacaoNormalizaCamposDeContatoEPreservaApresentacao() throws Exception {
        PublicProfilePublicationRequest requisicao = MAPPER.readValue(publicacaoJson(
                "  Maria-Oliveira  ", "  Título  ", "  apresentação   livre  ",
                "(55) 11 99999-9999", "  Contato@Exemplo.COM ", "(11) 98888-7777",
                "  https://instagram.com/maria  ", "  mensagem  "), PublicProfilePublicationRequest.class);

        assertThat(requisicao.slug()).isEqualTo("Maria-Oliveira");
        assertThat(requisicao.titulo()).isEqualTo("Título");
        assertThat(requisicao.apresentacao()).isEqualTo("  apresentação   livre  ");
        assertThat(requisicao.whatsappNumero()).isEqualTo("5511999999999");
        assertThat(requisicao.emailContato()).isEqualTo("contato@exemplo.com");
        assertThat(requisicao.telefoneContato()).isEqualTo("11988887777");
        assertThat(requisicao.instagramUrl()).isEqualTo("https://instagram.com/maria");
        assertThat(requisicao.whatsappMensagem()).isEqualTo("mensagem");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void whatsappComSinalDeMaisContinuaInvalidoEmVezDeSerCorrigido() throws Exception {
        PublicProfilePublicationRequest requisicao = MAPPER.readValue(publicacaoJson(
                "maria", null, null, "+55 (11) 99999-9999", null, null, null, null),
                PublicProfilePublicationRequest.class);

        assertThat(requisicao.whatsappNumero()).isEqualTo("+5511999999999");
        assertThat(VALIDADOR.validate(requisicao))
                .extracting(violacao -> violacao.getPropertyPath().toString())
                .contains("whatsappNumero");
    }

    @Test
    void whatsappComLetrasContinuaInvalido() throws Exception {
        PublicProfilePublicationRequest requisicao = MAPPER.readValue(publicacaoJson(
                "maria", null, null, "abc11999999999", null, null, null, null),
                PublicProfilePublicationRequest.class);

        assertThat(requisicao.whatsappNumero()).isEqualTo("abc11999999999");
        assertThat(VALIDADOR.validate(requisicao)).isNotEmpty();
    }

    private static String publicacaoJson(String slug, String titulo, String apresentacao,
            String whatsappNumero, String emailContato, String telefoneContato,
            String instagramUrl, String whatsappMensagem) {
        return """
                {
                  "slug": %s,
                  "titulo": %s,
                  "apresentacao": %s,
                  "whatsappNumero": %s,
                  "whatsappMensagem": %s,
                  "mostrarValores": true,
                  "emailContato": %s,
                  "telefoneContato": %s,
                  "instagramUrl": %s,
                  "modalidades": []
                }
                """.formatted(texto(slug), texto(titulo), texto(apresentacao), texto(whatsappNumero),
                texto(whatsappMensagem), texto(emailContato), texto(telefoneContato), texto(instagramUrl));
    }

    private static String texto(String valor) {
        return valor == null ? "null" : "\"" + valor.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    @Test
    void emailContatoOpcionalVazioOuComEspacosEhAceitoPelaValidacao() throws Exception {
        PublicProfilePublicationRequest vazio = publicacaoComEmailContato("\"\"");
        PublicProfilePublicationRequest espacos = publicacaoComEmailContato("\"   \"");
        PublicProfilePublicationRequest nulo = publicacaoComEmailContato("null");

        assertThat(vazio.emailContato()).isEmpty();
        assertThat(espacos.emailContato()).isEmpty();
        assertThat(nulo.emailContato()).isNull();
        assertThat(VALIDADOR.validate(vazio)).isEmpty();
        assertThat(VALIDADOR.validate(espacos)).isEmpty();
        assertThat(VALIDADOR.validate(nulo)).isEmpty();
    }

    @Test
    void emailContatoOmitidoEhRejeitadoPeloDeserializerDoContrato() {
        String json = """
                {
                  "slug": "maria",
                  "titulo": null,
                  "apresentacao": null,
                  "whatsappNumero": null,
                  "whatsappMensagem": null,
                  "mostrarValores": true,
                  "telefoneContato": null,
                  "instagramUrl": null,
                  "modalidades": []
                }
                """;

        assertThatThrownBy(() -> MAPPER.readValue(json, PublicProfilePublicationRequest.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void emailContatoInvalidoContinuaSendoRejeitado() throws Exception {
        PublicProfilePublicationRequest invalido = publicacaoComEmailContato("\"endereco-invalido\"");

        assertThat(VALIDADOR.validate(invalido)).isNotEmpty();
    }

    private static PublicProfilePublicationRequest publicacaoComEmailContato(String emailJson) throws Exception {
        return MAPPER.readValue("""
                {
                  "slug": "maria",
                  "titulo": null,
                  "apresentacao": null,
                  "whatsappNumero": null,
                  "whatsappMensagem": null,
                  "mostrarValores": true,
                  "emailContato": %s,
                  "telefoneContato": null,
                  "instagramUrl": null,
                  "modalidades": []
                }
                """.formatted(emailJson), PublicProfilePublicationRequest.class);
    }

    @Test
    void modalidadeDeCatalogoRejeitaCoercaoNosCamposTextuaisProtegidos() {
        for (String escalar : new String[] { "123", "1.5", "true" }) {
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"nome\":" + escalar + "}", ModalidadeCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"descricao\":" + escalar + "}", ModalidadeCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
        assertThatThrownBy(() -> MAPPER.readValue("{\"nome\":[]}", ModalidadeCreateRequest.class))
                .isInstanceOf(MismatchedInputException.class);
    }
}
