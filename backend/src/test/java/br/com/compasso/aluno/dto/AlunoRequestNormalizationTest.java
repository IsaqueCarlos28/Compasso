package br.com.compasso.aluno.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Normalização dos DTOs de aluno antes do Bean Validation. */
class AlunoRequestNormalizationTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void cadastroNormalizaNomeTelefoneEEmailEPreservaTextoLivre() throws Exception {
        AlunoCreateRequest requisicao = MAPPER.readValue("""
                {
                  "nome": "  Maria Oliveira  ",
                  "telefone": "(11) 99999-9999",
                  "dataNascimento": "2000-01-31",
                  "email": "  Aluno@Exemplo.COM ",
                  "observacoes": "  prefere   aulas à noite  ",
                  "responsavelLegal": { "nome": "  João  ", "contato": "  (11) 98888-7777  " }
                }
                """, AlunoCreateRequest.class);

        assertThat(requisicao.nome()).isEqualTo("Maria Oliveira");
        assertThat(requisicao.telefone()).isEqualTo("11999999999");
        assertThat(requisicao.email()).isEqualTo("aluno@exemplo.com");
        assertThat(requisicao.observacoes()).isEqualTo("  prefere   aulas à noite  ");
        assertThat(requisicao.responsavelLegal().nome()).isEqualTo("João");
        assertThat(requisicao.responsavelLegal().contato()).isEqualTo("  (11) 98888-7777  ");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void telefoneComLetrasNaoViraNumeroAparentementeValido() throws Exception {
        AlunoCreateRequest requisicao = MAPPER.readValue("""
                { "nome": "Ana", "telefone": "abc11999999999", "dataNascimento": "2000-01-01" }
                """, AlunoCreateRequest.class);

        assertThat(requisicao.telefone()).isEqualTo("abc11999999999");
    }

    @Test
    void patchNormalizaApenasCamposPresentesERegistraPresenca() throws Exception {
        AlunoPatchRequest patch = MAPPER.readValue("""
                { "nome": "  Ana  ", "telefone": "(11) 99999-9999", "email": "  A@B.COM " }
                """, AlunoPatchRequest.class);

        assertThat(patch.getNome()).isEqualTo("Ana");
        assertThat(patch.getTelefone()).isEqualTo("11999999999");
        assertThat(patch.getEmail()).isEqualTo("a@b.com");
        assertThat(patch.possui("nome")).isTrue();
        assertThat(patch.possui("telefone")).isTrue();
        assertThat(patch.possui("email")).isTrue();
        assertThat(patch.possui("dataNascimento")).isFalse();
        assertThat(patch.getDataNascimento()).isNull();
    }

    @Test
    void patchDistingueCampoAusenteDeNuloExplicito() throws Exception {
        AlunoPatchRequest comNulo = MAPPER.readValue("{\"email\":null}", AlunoPatchRequest.class);
        AlunoPatchRequest semCampo = MAPPER.readValue("{}", AlunoPatchRequest.class);

        assertThat(comNulo.possui("email")).isTrue();
        assertThat(comNulo.getEmail()).isNull();
        assertThat(semCampo.possui("email")).isFalse();
    }

    @Test
    void patchPreservaObservacoes() throws Exception {
        AlunoPatchRequest patch = MAPPER.readValue(
                "{\"observacoes\":\"  texto   livre  \"}", AlunoPatchRequest.class);

        assertThat(patch.getObservacoes()).isEqualTo("  texto   livre  ");
    }

    @Test
    void responsavelPatchNormalizaSomenteONome() throws Exception {
        ResponsavelLegalPatchRequest patch = MAPPER.readValue(
                "{\"nome\":\"  João  \",\"contato\":\"  ligar após 18h  \"}",
                ResponsavelLegalPatchRequest.class);

        assertThat(patch.getNome()).isEqualTo("João");
        assertThat(patch.getContato()).isEqualTo("  ligar após 18h  ");
        assertThat(patch.possui("nome")).isTrue();
        assertThat(patch.possui("contato")).isTrue();
    }

    @Test
    void nomeComUnicodeEEmojiEhPreservado() throws Exception {
        AlunoCreateRequest requisicao = MAPPER.readValue("""
                { "nome": "  José D’Ávila 🎸  ", "telefone": "11999999999", "dataNascimento": "2000-01-01" }
                """, AlunoCreateRequest.class);

        assertThat(requisicao.nome()).isEqualTo("José D’Ávila 🎸");
    }

    @Test
    void emailOpcionalVazioEspacosENuloEhAceitoPelaValidacao() throws Exception {
        AlunoCreateRequest vazio = alunoComEmail("\"\"");
        AlunoCreateRequest espacos = alunoComEmail("\"   \"");
        AlunoCreateRequest nulo = alunoComEmail("null");

        assertThat(vazio.email()).isEmpty();
        assertThat(espacos.email()).isEmpty();
        assertThat(nulo.email()).isNull();
        assertThat(VALIDADOR.validate(vazio)).isEmpty();
        assertThat(VALIDADOR.validate(espacos)).isEmpty();
        assertThat(VALIDADOR.validate(nulo)).isEmpty();
    }

    @Test
    void emailOpcionalOmitidoEhAceito() throws Exception {
        AlunoCreateRequest omitido = MAPPER.readValue("""
                { "nome": "Ana", "telefone": "11999999999", "dataNascimento": "2000-01-01" }
                """, AlunoCreateRequest.class);

        assertThat(omitido.email()).isNull();
        assertThat(VALIDADOR.validate(omitido)).isEmpty();
    }

    @Test
    void emailInvalidoContinuaSendoRejeitado() throws Exception {
        AlunoCreateRequest invalido = alunoComEmail("\"endereco-invalido\"");

        assertThat(VALIDADOR.validate(invalido)).isNotEmpty();
    }

    @Test
    void patchEmailDistingueAusenteNuloVazioEEspacos() throws Exception {
        AlunoPatchRequest ausente = MAPPER.readValue("{}", AlunoPatchRequest.class);
        AlunoPatchRequest nulo = MAPPER.readValue("{\"email\":null}", AlunoPatchRequest.class);
        AlunoPatchRequest vazio = MAPPER.readValue("{\"email\":\"\"}", AlunoPatchRequest.class);
        AlunoPatchRequest espacos = MAPPER.readValue("{\"email\":\"   \"}", AlunoPatchRequest.class);

        assertThat(ausente.possui("email")).isFalse();
        assertThat(nulo.possui("email")).isTrue();
        assertThat(nulo.getEmail()).isNull();
        assertThat(vazio.possui("email")).isTrue();
        assertThat(vazio.getEmail()).isEmpty();
        assertThat(espacos.possui("email")).isTrue();
        assertThat(espacos.getEmail()).isEmpty();
        assertThat(VALIDADOR.validate(nulo)).isEmpty();
        assertThat(VALIDADOR.validate(vazio)).isEmpty();
        assertThat(VALIDADOR.validate(espacos)).isEmpty();
    }

    private static AlunoCreateRequest alunoComEmail(String emailJson) throws Exception {
        return MAPPER.readValue("""
                {
                  "nome": "Ana",
                  "telefone": "11999999999",
                  "dataNascimento": "2000-01-01",
                  "email": %s
                }
                """.formatted(emailJson), AlunoCreateRequest.class);
    }

    @Test
    void cadastroRejeitaCoercaoDeEscalaresNosCamposTextuaisProtegidos() {
        for (String escalar : new String[] { "123", "1.5", "true" }) {
            assertThatThrownBy(() -> MAPPER.readValue("{\"nome\":" + escalar + "}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"telefone\":" + escalar + "}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"observacoes\":" + escalar + "}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"responsavelLegal\":{\"nome\":" + escalar + "}}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"responsavelLegal\":{\"contato\":" + escalar + "}}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
    }

    @Test
    void cadastroRejeitaObjetoEArrayNosCamposProtegidos() {
        for (String estrutural : new String[] { "{}", "[]" }) {
            assertThatThrownBy(() -> MAPPER.readValue("{\"telefone\":" + estrutural + "}", AlunoCreateRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
    }

    @Test
    void patchRejeitaCoercaoEMantemDistincaoEntreAusenteENulo() throws Exception {
        for (String escalar : new String[] { "123", "1.5", "true" }) {
            assertThatThrownBy(() -> MAPPER.readValue("{\"nome\":" + escalar + "}", AlunoPatchRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"telefone\":" + escalar + "}", AlunoPatchRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"observacoes\":" + escalar + "}", AlunoPatchRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue(
                    "{\"responsavelLegal\":{\"contato\":" + escalar + "}}", AlunoPatchRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }

        AlunoPatchRequest nulo = MAPPER.readValue("{\"nome\":null}", AlunoPatchRequest.class);
        AlunoPatchRequest ausente = MAPPER.readValue("{}", AlunoPatchRequest.class);

        assertThat(nulo.possui("nome")).isTrue();
        assertThat(nulo.getNome()).isNull();
        assertThat(ausente.possui("nome")).isFalse();
    }

    @Test
    void stringLegitimaComUnicodeEEmojiContinuaPreservada() throws Exception {
        AlunoCreateRequest requisicao = MAPPER.readValue("""
                { "nome": "  José D’Ávila 🎸  ", "telefone": "11999999999",
                  "dataNascimento": "2000-01-01", "observacoes": "  café ☕  " }
                """, AlunoCreateRequest.class);

        assertThat(requisicao.nome()).isEqualTo("José D’Ávila 🎸");
        assertThat(requisicao.observacoes()).isEqualTo("  café ☕  ");
    }
}
