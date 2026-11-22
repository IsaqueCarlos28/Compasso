package br.com.compasso.shared.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import br.com.compasso.support.AbstractApiIntegrationTest;

class EmailDispatcherTest extends AbstractApiIntegrationTest {

    @Autowired
    private EmailDispatcher emailDispatcher;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void deveEnviarAposCommitQuandoTransacaoForConfirmada() {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        EmailMessage mensagem = mensagem("commit");

        tx.execute(status -> {
            emailDispatcher.enviarAposCommit(mensagem);
            verify(emailSender, never()).enviar(mensagem);
            return null;
        });

        verify(emailSender, times(1)).enviar(mensagem);
    }

    @Test
    void naoDeveEnviarQuandoTransacaoFizerRollback() {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        EmailMessage mensagem = mensagem("rollback");

        tx.execute(status -> {
            emailDispatcher.enviarAposCommit(mensagem);
            status.setRollbackOnly();
            return null;
        });

        verify(emailSender, never()).enviar(mensagem);
    }

    @Test
    void deveAbsorverFalhaDoProvedorAposCommitSemReverterTransacao() {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        EmailMessage mensagem = mensagem("falha-provedor");
        UUID versaoId = UUID.randomUUID();
        String versao = "t-" + versaoId.toString().substring(0, 18);

        doThrow(new RuntimeException("falha simulada do provedor")).when(emailSender).enviar(mensagem);

        tx.execute(status -> {
            jdbcTemplate.update("""
                    INSERT INTO versao_documento_legal (id_versao, tipo, versao, publicada_em)
                    VALUES (?, 'termos_uso', ?, ?)
                    """, versaoId, versao, OffsetDateTime.parse("2026-01-01T00:00:00Z"));
            emailDispatcher.enviarAposCommit(mensagem);
            return null;
        });

        verify(emailSender, times(1)).enviar(mensagem);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM versao_documento_legal WHERE id_versao = ?",
                Integer.class,
                versaoId);
        assertThat(count).isEqualTo(1);
    }

    @Test
    void deveEnviarImediatamenteQuandoNaoHaTransacaoAtiva() {
        EmailMessage mensagem = mensagem("sem-transacao");

        emailDispatcher.enviarAposCommit(mensagem);

        verify(emailSender, times(1)).enviar(mensagem);
    }

    private EmailMessage mensagem(String sufixo) {
        return new EmailMessage(
                "destinatario+" + sufixo + "@exemplo.test",
                "Assunto " + sufixo,
                "Corpo " + sufixo);
    }
}
