package br.com.compasso.usuario.dto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.json.JsonMapper;

/** Normalização dos DTOs de autenticação antes do Bean Validation. */
class AuthRequestNormalizationTest {

    private static final Validator VALIDADOR = Validation.buildDefaultValidatorFactory().getValidator();
    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    @Test
    void cadastroNormalizaCamposEPreservaSenha() throws Exception {
        RegisterRequest requisicao = MAPPER.readValue("""
                {
                  "email": "  Usuario@Exemplo.COM  ",
                  "senha": "  senha com espacos  ",
                  "nome": "  José  ",
                  "razaoSocial": "  Estúdio Compasso  ",
                  "cnpj": "12.abc.345/01de-35",
                  "emailContato": "  Contato@Exemplo.COM  ",
                  "telefoneContato": "+55 (11) 99999-9999"
                }
                """, RegisterRequest.class);

        assertThat(requisicao.email()).isEqualTo("usuario@exemplo.com");
        assertThat(requisicao.nome()).isEqualTo("José");
        assertThat(requisicao.razaoSocial()).isEqualTo("Estúdio Compasso");
        assertThat(requisicao.cnpj()).isEqualTo("12ABC34501DE35");
        assertThat(requisicao.emailContato()).isEqualTo("contato@exemplo.com");
        assertThat(requisicao.telefoneContato()).isEqualTo("+5511999999999");
        assertThat(requisicao.senha()).isEqualTo("  senha com espacos  ");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void cnpjInvalidoNaoSeTransformaEmDocumentoValido() throws Exception {
        RegisterRequest requisicao = MAPPER.readValue("""
                {
                  "email": "a@b.com",
                  "senha": "senha123",
                  "nome": "Ana",
                  "razaoSocial": "Razão",
                  "cnpj": "12.abc.345/01de-3!",
                  "emailContato": null,
                  "telefoneContato": null
                }
                """, RegisterRequest.class);

        assertThat(requisicao.cnpj()).isEqualTo("12ABC34501DE3!");
        assertThat(VALIDADOR.validate(requisicao))
                .extracting(violacao -> violacao.getPropertyPath().toString())
                .contains("cnpj");
    }

    @Test
    void loginNormalizaEmailEPreservaSenha() throws Exception {
        LoginRequest requisicao = MAPPER.readValue(
                "{\"email\":\"  Usuario@Exemplo.COM \",\"senha\":\" Senha1 \"}", LoginRequest.class);

        assertThat(requisicao.email()).isEqualTo("usuario@exemplo.com");
        assertThat(requisicao.senha()).isEqualTo(" Senha1 ");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void emailRequestNormalizaEmail() throws Exception {
        EmailRequest requisicao = MAPPER.readValue(
                "{\"email\":\"  Usuario@Exemplo.COM \"}", EmailRequest.class);

        assertThat(requisicao.email()).isEqualTo("usuario@exemplo.com");
        assertThat(VALIDADOR.validate(requisicao)).isEmpty();
    }

    @Test
    void emailInvalidoContinuaSendoRejeitadoPelaValidacao() throws Exception {
        EmailRequest requisicao = MAPPER.readValue("{\"email\":\"sem-arroba\"}", EmailRequest.class);

        assertThat(requisicao.email()).isEqualTo("sem-arroba");
        assertThat(VALIDADOR.validate(requisicao)).isNotEmpty();
    }

    @Test
    void tokensESenhasNaoSaoNormalizados() throws Exception {
        VerifyEmailRequest verificacao = MAPPER.readValue(
                "{\"token\":\" abc def \"}", VerifyEmailRequest.class);
        PasswordRecoveryConfirmRequest recuperacao = MAPPER.readValue(
                "{\"token\":\" abc \",\"novaSenha\":\" Senha1 \"}", PasswordRecoveryConfirmRequest.class);
        LegalAcceptanceRequest aceite = MAPPER.readValue(
                "{\"termosVersao\":\" 1.0 \",\"politicaVersao\":\" 1.0 \"}", LegalAcceptanceRequest.class);

        assertThat(verificacao.token()).isEqualTo(" abc def ");
        assertThat(recuperacao.token()).isEqualTo(" abc ");
        assertThat(recuperacao.novaSenha()).isEqualTo(" Senha1 ");
        assertThat(aceite.termosVersao()).isEqualTo(" 1.0 ");
    }

    @Test
    void emailContatoOpcionalVazioOuComEspacosEhAceitoPelaValidacao() throws Exception {
        RegisterRequest vazio = cadastroComEmailContato("\"\"");
        RegisterRequest espacos = cadastroComEmailContato("\"   \"");
        RegisterRequest nulo = cadastroComEmailContato("null");

        assertThat(vazio.emailContato()).isEmpty();
        assertThat(espacos.emailContato()).isEmpty();
        assertThat(nulo.emailContato()).isNull();
        assertThat(VALIDADOR.validate(vazio)).isEmpty();
        assertThat(VALIDADOR.validate(espacos)).isEmpty();
        assertThat(VALIDADOR.validate(nulo)).isEmpty();
    }

    @Test
    void emailContatoOmitidoEhAceito() throws Exception {
        RegisterRequest omitido = MAPPER.readValue("""
                {
                  "email": "cadastro@exemplo.com",
                  "senha": "Senha123",
                  "nome": "Ana",
                  "razaoSocial": "Estúdio",
                  "cnpj": "11222333000181",
                  "telefoneContato": null
                }
                """, RegisterRequest.class);

        assertThat(omitido.emailContato()).isNull();
        assertThat(VALIDADOR.validate(omitido)).isEmpty();
    }

    @Test
    void emailContatoInvalidoContinuaSendoRejeitado() throws Exception {
        RegisterRequest invalido = cadastroComEmailContato("\"endereco-invalido\"");

        assertThat(invalido.emailContato()).isEqualTo("endereco-invalido");
        assertThat(VALIDADOR.validate(invalido)).isNotEmpty();
    }

    private static RegisterRequest cadastroComEmailContato(String emailContatoJson) throws Exception {
        return MAPPER.readValue("""
                {
                  "email": "cadastro@exemplo.com",
                  "senha": "Senha123",
                  "nome": "Ana",
                  "razaoSocial": "Estúdio",
                  "cnpj": "11222333000181",
                  "emailContato": %s,
                  "telefoneContato": null
                }
                """.formatted(emailContatoJson), RegisterRequest.class);
    }

    @Test
    void rejeitaCoercaoDeEscalaresNosCamposTextuaisProtegidos() {
        for (String escalar : new String[] { "123", "1.5", "true" }) {
            assertThatThrownBy(() -> MAPPER.readValue("{\"nome\":" + escalar + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"razaoSocial\":" + escalar + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"cnpj\":" + escalar + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"telefoneContato\":" + escalar + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
    }

    @Test
    void rejeitaObjetoEArrayNosCamposTextuaisProtegidos() {
        for (String estrutural : new String[] { "{}", "[]" }) {
            assertThatThrownBy(() -> MAPPER.readValue("{\"nome\":" + estrutural + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
            assertThatThrownBy(() -> MAPPER.readValue("{\"cnpj\":" + estrutural + "}", RegisterRequest.class))
                    .isInstanceOf(MismatchedInputException.class);
        }
    }

    @Test
    void cnpjNumericoValidoComoStringNaoEhAceitoComoNumero() {
        // 11222333000181 é um CNPJ válido; como número JSON, deve ser rejeitado.
        assertThatThrownBy(() -> MAPPER.readValue("{\"cnpj\":11222333000181}", RegisterRequest.class))
                .isInstanceOf(MismatchedInputException.class);
    }

    @Test
    void nuloEOmitidoContinuamComAMesmaSemantica() throws Exception {
        RegisterRequest comNulo = MAPPER.readValue("{\"nome\":null}", RegisterRequest.class);
        RegisterRequest omitido = MAPPER.readValue("{}", RegisterRequest.class);

        assertThat(comNulo.nome()).isNull();
        assertThat(omitido.nome()).isNull();
        // @NotBlank continua rejeitando o obrigatório nulo.
        assertThat(VALIDADOR.validate(comNulo)).isNotEmpty();
    }
}
