package br.com.compasso.shared.jackson;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.annotation.JsonDeserialize;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/**
 * Documenta o comportamento padrão do Jackson para campos String e o efeito do
 * deserializer estrito. A configuração espelha a relevante do projeto
 * (rejeição de propriedades desconhecidas); o restante é o padrão do Jackson.
 */
class StrictStringDeserializerTest {

    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    record CampoEstrito(@JsonDeserialize(using = StrictStringDeserializer.class) String valor) {
    }

    record CampoLivre(String valor) {
    }

    @Test
    void preservaStringIntegralmenteSemNormalizar() throws Exception {
        String texto = "  José D’Ávila 🎸 李  ";

        assertThat(MAPPER.readValue("{\"valor\":\"" + texto + "\"}", CampoEstrito.class).valor())
                .isEqualTo(texto);
    }

    @Test
    void aceitaNuloEMantemOmitidoComoNulo() throws Exception {
        assertThat(MAPPER.readValue("{\"valor\":null}", CampoEstrito.class).valor()).isNull();
        assertThat(MAPPER.readValue("{}", CampoEstrito.class).valor()).isNull();
    }

    @Test
    void rejeitaNumeroInteiro() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":123}", CampoEstrito.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void rejeitaNumeroDecimal() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":1.5}", CampoEstrito.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void rejeitaBooleano() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":true}", CampoEstrito.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void rejeitaObjeto() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":{}}", CampoEstrito.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void rejeitaArray() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":[]}", CampoEstrito.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void semProtecaoOJacksonConverteEscalaresEmTexto() throws Exception {
        // Comportamento padrão que motiva a proteção.
        assertThat(MAPPER.readValue("{\"valor\":123}", CampoLivre.class).valor()).isEqualTo("123");
        assertThat(MAPPER.readValue("{\"valor\":1.5}", CampoLivre.class).valor()).isEqualTo("1.5");
        assertThat(MAPPER.readValue("{\"valor\":true}", CampoLivre.class).valor()).isEqualTo("true");
    }

    @Test
    void semProtecaoObjetoEArrayJaSaoRejeitadosPeloJackson() {
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":{}}", CampoLivre.class))
                .isInstanceOf(MismatchedInputException.class);
        assertThatThrownBy(() -> MAPPER.readValue("{\"valor\":[]}", CampoLivre.class))
                .isInstanceOf(MismatchedInputException.class);
    }
}
