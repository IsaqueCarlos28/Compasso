package br.com.compasso.financeiro.scheduler;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;

import br.com.compasso.support.AbstractApiIntegrationTest;

class GeracaoCobrancaAgendadorContextTest extends AbstractApiIntegrationTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private GeracaoCobrancaAgendador agendador;

    @Test
    void beanDoAgendadorEstaRegistradoNoContexto() {
        assertThat(agendador).isNotNull();
        assertThat(applicationContext.getBean(GeracaoCobrancaAgendador.class)).isSameAs(agendador);
    }
}
