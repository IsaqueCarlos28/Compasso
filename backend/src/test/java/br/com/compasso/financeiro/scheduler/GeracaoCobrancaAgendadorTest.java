package br.com.compasso.financeiro.scheduler;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;

import java.lang.reflect.Method;

import org.junit.jupiter.api.Test;
import org.springframework.scheduling.annotation.Scheduled;

import br.com.compasso.CompassoApplication;
import br.com.compasso.financeiro.service.GeracaoCobrancaService;

class GeracaoCobrancaAgendadorTest {

    @Test
    void agendadorPossuiCronETimezoneEsperados() throws Exception {
        Method metodo = GeracaoCobrancaAgendador.class.getDeclaredMethod("gerarCobrancasMensais");
        Scheduled scheduled = metodo.getAnnotation(Scheduled.class);

        assertThat(scheduled).isNotNull();
        assertThat(scheduled.cron()).isEqualTo("0 0 6 * * *");
        assertThat(scheduled.zone()).isEqualTo("America/Sao_Paulo");
    }

    @Test
    void agendadorDelegaParaServicoDeGeracao() {
        GeracaoCobrancaService servico = mock(GeracaoCobrancaService.class);
        GeracaoCobrancaAgendador agendador = new GeracaoCobrancaAgendador(servico);

        agendador.gerarCobrancasMensais();

        verify(servico).gerarCobrancasMensais();
        verifyNoMoreInteractions(servico);
    }

    @Test
    void schedulingEstaHabilitadoNaAplicacao() {
        assertThat(CompassoApplication.class.isAnnotationPresent(
                org.springframework.scheduling.annotation.EnableScheduling.class)).isTrue();
    }
}
