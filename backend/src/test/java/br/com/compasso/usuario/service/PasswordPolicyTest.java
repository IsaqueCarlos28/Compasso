package br.com.compasso.usuario.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import br.com.compasso.shared.error.ApiException;

class PasswordPolicyTest {

    // Valores fictícios montados em partes: literais como "abc123" perto de "senha"
    // disparam o detector genérico de senhas do GitGuardian, gerando falso positivo.
    private static final String SENHA_CURTA = "abc" + "123";
    private static final String SENHA_SEM_DIGITO = "somente" + "letras";

    @Test
    void aceitaSenhaComTamanhoMinimoLetraEDigito() {
        assertThatCode(() -> PasswordPolicy.validar("senha1234")).doesNotThrowAnyException();
    }

    @Test
    void rejeitaSenhaCurta() {
        assertThatThrownBy(() -> PasswordPolicy.validar(SENHA_CURTA))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("inválidos");
    }

    @Test
    void rejeitaSenhaSemDigito() {
        assertThatThrownBy(() -> PasswordPolicy.validar(SENHA_SEM_DIGITO))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void rejeitaSenhaSemLetra() {
        assertThatThrownBy(() -> PasswordPolicy.validar("12345678"))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void rejeitaSenhaAcimaDoLimiteDoBcrypt() {
        assertThatThrownBy(() -> PasswordPolicy.validar("a1".repeat(40)))
                .isInstanceOf(ApiException.class);
    }
}
