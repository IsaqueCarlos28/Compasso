package br.com.compasso.shared.error;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.SQLException;

import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.HttpMediaTypeNotSupportedException;

import br.com.compasso.shared.web.RequestIdFilter;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();
    private MockHttpServletRequest request;

    @BeforeEach
    void setUp() {
        request = new MockHttpServletRequest("POST", "/api/v1/planos/00000000-0000-0000-0000-000000000001/encerramento");
        request.setAttribute(RequestIdFilter.ATRIBUTO, "req-123");
    }

    @Test
    void mapeiaViolacaoConhecidaPorNomeDeConstraint() {
        SQLException sql = new SQLException("violates check constraint \"ck_plano_encerramento\"", "23514");
        ConstraintViolationException hibernate = new ConstraintViolationException("constraint", sql, "ck_plano_encerramento");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", hibernate);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertThat(resposta.getStatusCode().value()).isEqualTo(409);
        assertThat(resposta.getBody()).isNotNull();
        assertThat(resposta.getBody().getProperties()).containsEntry("code", ErrorCodes.CONFLICT);
        assertThat(resposta.getBody().getDetail()).isEqualTo(
                "A data de encerramento do plano deve ser igual ou posterior à data de início.");
        assertThat(resposta.getBody().getProperties()).containsEntry("requestId", "req-123");
        assertThat(resposta.getBody().getDetail()).doesNotContain("ck_plano_encerramento");
    }

    @Test
    void mapeiaViolacaoConhecidaPorMensagemDeTrigger() {
        SQLException sql = new SQLException("Uma aula cancelada não pode voltar a outro status.", "23514");
        ConstraintViolationException hibernate = new ConstraintViolationException("trigger", sql, null);
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", hibernate);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertThat(resposta.getStatusCode().value()).isEqualTo(409);
        assertThat(resposta.getBody()).isNotNull();
        assertThat(resposta.getBody().getDetail()).isEqualTo("Uma aula cancelada não pode ser reaberta.");
        assertNaoExpoeDetalhesInternos(resposta.getBody());
    }

    @Test
    void violacao23505NaoMapeadaRetornaErroInternoSeguro() {
        SQLException sql = new SQLException("duplicate key value violates unique constraint \"uq_desconhecida\"", "23505");
        ConstraintViolationException hibernate = new ConstraintViolationException("unique", sql, "uq_desconhecida");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", hibernate);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertErroInternoSeguro(resposta);
    }

    @Test
    void violacao23514NaoMapeadaRetornaErroInternoSeguro() {
        SQLException sql = new SQLException("violates check constraint \"ck_desconhecida\"", "23514");
        ConstraintViolationException hibernate = new ConstraintViolationException("check", sql, "ck_desconhecida");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", hibernate);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertErroInternoSeguro(resposta);
    }

    @Test
    void violacao23503NaoMapeadaRetornaErroInternoSeguro() {
        SQLException sql = new SQLException("violates foreign key constraint \"fk_desconhecida\"", "23503");
        ConstraintViolationException hibernate = new ConstraintViolationException("fk", sql, "fk_desconhecida");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", hibernate);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertErroInternoSeguro(resposta);
    }

    @Test
    void violacaoInesperadaRetornaErroInternoSemDetalhes() {
        SQLException sql = new SQLException("null value in column \"nome\" violates not-null constraint", "23502");
        DataIntegrityViolationException ex = new DataIntegrityViolationException("db", sql);

        ResponseEntity<ProblemDetail> resposta = handler.tratarViolacaoDeIntegridade(ex, request);

        assertErroInternoSeguro(resposta);
    }

    @Test
    void midiaNaoSuportadaRetorna415ProblemDetailSeguro() {
        HttpMediaTypeNotSupportedException ex = new HttpMediaTypeNotSupportedException(
                MediaType.APPLICATION_JSON_VALUE,
                java.util.List.of(MediaType.valueOf("application/merge-patch+json")));

        ResponseEntity<ProblemDetail> resposta = handler.tratarMidiaNaoSuportada(ex, request);

        assertThat(resposta.getStatusCode().value()).isEqualTo(415);
        assertThat(resposta.getHeaders().getFirst("Content-Type")).isNull();
        assertThat(resposta.getBody()).isNotNull();
        ProblemDetail problema = resposta.getBody();
        assertThat(problema.getStatus()).isEqualTo(415);
        assertThat(problema.getTitle()).isEqualTo("Tipo de mídia não suportado");
        assertThat(problema.getDetail()).isEqualTo("O tipo de mídia da requisição não é suportado.");
        assertThat(problema.getProperties()).containsEntry("code", ErrorCodes.UNSUPPORTED_MEDIA_TYPE);
        assertThat(problema.getProperties()).containsEntry("requestId", "req-123");
        assertThat(problema.getType()).isNotNull();
        assertThat(problema.getInstance()).isNotNull();
        assertNaoExpoeDetalhesInternos(problema);
        assertThat(problema.getDetail()).doesNotContain("application/json");
        assertThat(problema.getDetail()).doesNotContain("HttpMediaTypeNotSupportedException");
    }

    @Test
    void excecaoInesperadaContinuaRetornando500() {
        RuntimeException ex = new RuntimeException("detalhe interno sensível");

        ResponseEntity<ProblemDetail> resposta = handler.tratarErroInesperado(ex, request);

        assertThat(resposta.getStatusCode().value()).isEqualTo(500);
        assertThat(resposta.getBody()).isNotNull();
        assertThat(resposta.getBody().getProperties()).containsEntry("code", ErrorCodes.INTERNAL_ERROR);
        assertThat(resposta.getBody().getDetail()).isEqualTo("Não foi possível concluir a operação.");
        assertThat(resposta.getBody().getProperties()).containsEntry("requestId", "req-123");
        assertThat(resposta.getBody().getDetail()).doesNotContain("sensível");
        assertThat(resposta.getBody().getDetail()).doesNotContain("RuntimeException");
    }

    private void assertErroInternoSeguro(ResponseEntity<ProblemDetail> resposta) {
        assertThat(resposta.getStatusCode().value()).isEqualTo(500);
        assertThat(resposta.getBody()).isNotNull();
        ProblemDetail problema = resposta.getBody();
        assertThat(problema.getProperties()).containsEntry("code", ErrorCodes.INTERNAL_ERROR);
        assertThat(problema.getDetail()).isEqualTo("Não foi possível concluir a operação.");
        assertThat(problema.getProperties()).containsEntry("requestId", "req-123");
        assertThat(problema.getType()).isNotNull();
        assertThat(problema.getTitle()).isNotBlank();
        assertNaoExpoeDetalhesInternos(problema);
    }

    private void assertNaoExpoeDetalhesInternos(ProblemDetail problema) {
        String detalhe = String.valueOf(problema.getDetail());
        assertThat(detalhe).doesNotContain("SQL");
        assertThat(detalhe).doesNotContain("constraint");
        assertThat(detalhe).doesNotContain("uq_desconhecida");
        assertThat(detalhe).doesNotContain("ck_desconhecida");
        assertThat(detalhe).doesNotContain("fk_desconhecida");
        assertThat(detalhe).doesNotContain("not-null");
        assertThat(detalhe).doesNotContain("Exception");
        assertThat(problema.getProperties()).doesNotContainKey("trace");
        assertThat(problema.getProperties()).doesNotContainKey("stackTrace");
    }
}
