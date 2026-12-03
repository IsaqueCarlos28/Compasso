package br.com.compasso.shared.error;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import jakarta.servlet.http.HttpServletRequest;

/** Tratamento centralizado de erros no formato Problem Details. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> tratarApiException(ApiException ex, HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, ex.status(), ex.code(),
                ProblemDetailFactory.tituloDe(ex.status()), ex.getMessage(), ex.errors());

        ResponseEntity.BodyBuilder resposta = ResponseEntity.status(ex.status());
        if (ex instanceof LimiteExcedidoException limite) {
            resposta.header(HttpHeaders.RETRY_AFTER, Long.toString(limite.segundosDeEspera()));
        }

        return resposta.body(problema);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> tratarValidacao(MethodArgumentNotValidException ex,
            HttpServletRequest request) {
        List<ValidationError> erros = ex.getBindingResult().getFieldErrors().stream()
                .map(this::paraErroDeCampo)
                .toList();

        return respostaValidacao(request, erros);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ProblemDetail> tratarValidacaoDeParametros(HandlerMethodValidationException ex,
            HttpServletRequest request) {
        return respostaValidacao(request, List.of());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> tratarCorpoIlegivel(HttpMessageNotReadableException ex,
            HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.BAD_REQUEST,
                ErrorCodes.MALFORMED_JSON, ProblemDetailFactory.tituloDe(HttpStatus.BAD_REQUEST),
                "O corpo da requisição é inválido ou contém propriedades desconhecidas.", List.of());

        return ResponseEntity.badRequest().body(problema);
    }

    @ExceptionHandler({ MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class })
    public ResponseEntity<ProblemDetail> tratarParametroInvalido(Exception ex, HttpServletRequest request) {
        return respostaValidacao(request, List.of());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ProblemDetail> tratarUploadMuitoGrande(MaxUploadSizeExceededException ex,
            HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.PAYLOAD_TOO_LARGE,
                ErrorCodes.PAYLOAD_TOO_LARGE, "Arquivo muito grande",
                "O arquivo enviado excede o limite permitido.", List.of());

        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(problema);
    }

    @ExceptionHandler({ NoResourceFoundException.class, NoHandlerFoundException.class })
    public ResponseEntity<ProblemDetail> tratarRecursoInexistente(Exception ex, HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.NOT_FOUND, ErrorCodes.NOT_FOUND,
                ProblemDetailFactory.tituloDe(HttpStatus.NOT_FOUND), "O recurso solicitado não existe.", List.of());

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problema);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> tratarMetodoNaoSuportado(HttpRequestMethodNotSupportedException ex,
            HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.METHOD_NOT_ALLOWED,
                ErrorCodes.METHOD_NOT_ALLOWED, ProblemDetailFactory.tituloDe(HttpStatus.METHOD_NOT_ALLOWED),
                "O método HTTP não é suportado por este recurso.", List.of());

        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(problema);
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<ProblemDetail> tratarMidiaNaoAceitavel(HttpMediaTypeNotAcceptableException ex,
            HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.NOT_ACCEPTABLE,
                ErrorCodes.NOT_ACCEPTABLE, ProblemDetailFactory.tituloDe(HttpStatus.NOT_ACCEPTABLE),
                "O tipo de mídia solicitado não é suportado por este recurso.", List.of());

        return ResponseEntity.status(HttpStatus.NOT_ACCEPTABLE).body(problema);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ProblemDetail> tratarMidiaNaoSuportada(HttpMediaTypeNotSupportedException ex,
            HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                ErrorCodes.UNSUPPORTED_MEDIA_TYPE,
                ProblemDetailFactory.tituloDe(HttpStatus.UNSUPPORTED_MEDIA_TYPE),
                "O tipo de mídia da requisição não é suportado.", List.of());

        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(problema);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> tratarAcessoNegado(AccessDeniedException ex, HttpServletRequest request) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.FORBIDDEN, ErrorCodes.FORBIDDEN,
                ProblemDetailFactory.tituloDe(HttpStatus.FORBIDDEN), "A operação não é permitida.", List.of());

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(problema);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> tratarViolacaoDeIntegridade(DataIntegrityViolationException ex,
            HttpServletRequest request) {
        ViolacaoDeIntegridadeConhecida conhecida = identificarViolacaoConhecida(ex);
        if (conhecida != null) {
            log.warn("Violação de integridade conhecida ({}) ao processar {} {}", conhecida.codigo(),
                    request.getMethod(), request.getRequestURI());
            ProblemDetail problema = ProblemDetailFactory.criar(request, conhecida.status(), conhecida.codigo(),
                    ProblemDetailFactory.tituloDe(conhecida.status()), conhecida.detalhe(), List.of());
            return ResponseEntity.status(conhecida.status()).body(problema);
        }

        String sqlState = sqlState(ex);
        String nomeConstraint = nomeConstraint(ex);
        log.error("Violação de integridade não mapeada ao processar {} {} [sqlState={}, constraint={}].",
                request.getMethod(), request.getRequestURI(), sqlState, nomeConstraint, ex);
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.INTERNAL_SERVER_ERROR,
                ErrorCodes.INTERNAL_ERROR, ProblemDetailFactory.tituloDe(HttpStatus.INTERNAL_SERVER_ERROR),
                "Não foi possível concluir a operação.", List.of());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problema);
    }

    private ViolacaoDeIntegridadeConhecida identificarViolacaoConhecida(DataIntegrityViolationException ex) {
        String constraint = nomeConstraint(ex);
        String mensagem = mensagemMaisEspecifica(ex);

        if ("ck_plano_encerramento".equals(constraint) || contemMensagem(mensagem, "ck_plano_encerramento")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "A data de encerramento do plano deve ser igual ou posterior à data de início.");
        }
        if ("uq_plano_ativo_por_aluno".equals(constraint) || contemMensagem(mensagem, "uq_plano_ativo_por_aluno")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "O aluno já possui um plano ativo.");
        }
        if ("uq_pagamento_aula_ativo".equals(constraint) || contemMensagem(mensagem, "uq_pagamento_aula_ativo")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "Já existe uma cobrança ativa vinculada a esta aula.");
        }
        if ("uq_pagamento_aluno_periodo_ativo".equals(constraint)
                || contemMensagem(mensagem, "uq_pagamento_aluno_periodo_ativo")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "Já existe uma cobrança ativa para este período.");
        }
        if ("uq_pagamento_plano_periodo_inicio_mensal".equals(constraint)
                || contemMensagem(mensagem, "uq_pagamento_plano_periodo_inicio_mensal")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "Já existe uma cobrança mensal para este período do plano.");
        }

        if (contemMensagem(mensagem, "Uma aula cancelada não pode voltar a outro status")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "Uma aula cancelada não pode ser reaberta.");
        }
        if (contemMensagem(mensagem, "Um plano encerrado não pode ser reativado")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "Um plano encerrado não pode ser reativado.");
        }
        if (contemMensagem(mensagem, "As configurações de um plano encerrado são imutáveis")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "As configurações de um plano encerrado são imutáveis.");
        }
        if (contemMensagem(mensagem,
                "As configurações de um plano com cobranças não podem ser alteradas")) {
            return new ViolacaoDeIntegridadeConhecida(HttpStatus.CONFLICT, ErrorCodes.CONFLICT,
                    "As configurações de um plano com cobranças não podem ser alteradas. Encerre-o e crie outro plano.");
        }

        return null;
    }

    private String nomeConstraint(DataIntegrityViolationException ex) {
        Throwable atual = ex;
        while (atual != null) {
            if (atual instanceof org.hibernate.exception.ConstraintViolationException cve) {
                String nome = cve.getConstraintName();
                if (nome != null && !nome.isBlank()) {
                    return nome;
                }
            }
            atual = atual.getCause();
        }
        return null;
    }

    private String mensagemMaisEspecifica(DataIntegrityViolationException ex) {
        Throwable maisEspecifica = ex.getMostSpecificCause();
        if (maisEspecifica != null && maisEspecifica.getMessage() != null) {
            return maisEspecifica.getMessage();
        }
        return ex.getMessage();
    }

    private String sqlState(DataIntegrityViolationException ex) {
        Throwable atual = ex;
        while (atual != null) {
            if (atual instanceof org.hibernate.exception.ConstraintViolationException cve) {
                String sqlState = cve.getSQLState();
                if (sqlState != null && !sqlState.isBlank()) {
                    return sqlState;
                }
            }
            if (atual instanceof java.sql.SQLException sqle) {
                String sqlState = sqle.getSQLState();
                if (sqlState != null && !sqlState.isBlank()) {
                    return sqlState;
                }
            }
            atual = atual.getCause();
        }
        return null;
    }

    private boolean contemMensagem(String mensagem, String trecho) {
        return mensagem != null && mensagem.contains(trecho);
    }

    private record ViolacaoDeIntegridadeConhecida(HttpStatus status, String codigo, String detalhe) {
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> tratarErroInesperado(Exception ex, HttpServletRequest request) {
        log.error("Erro inesperado ao processar {} {}", request.getMethod(), request.getRequestURI(), ex);

        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.INTERNAL_SERVER_ERROR,
                ErrorCodes.INTERNAL_ERROR, ProblemDetailFactory.tituloDe(HttpStatus.INTERNAL_SERVER_ERROR),
                "Não foi possível concluir a operação.", List.of());

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problema);
    }

    private ResponseEntity<ProblemDetail> respostaValidacao(HttpServletRequest request, List<ValidationError> erros) {
        ProblemDetail problema = ProblemDetailFactory.criar(request, HttpStatus.BAD_REQUEST,
                ErrorCodes.VALIDATION_ERROR, ProblemDetailFactory.tituloDe(HttpStatus.BAD_REQUEST),
                "Um ou mais campos são inválidos.", erros);

        return ResponseEntity.badRequest().body(problema);
    }

    private ValidationError paraErroDeCampo(FieldError erro) {
        return new ValidationError(erro.getField(), codigoDe(erro), mensagemDe(erro));
    }

    private String codigoDe(FieldError erro) {
        if ("Email".equals(erro.getCode()) || "Pattern".equals(erro.getCode())) {
            return "INVALID_FORMAT";
        }
        if ("NotNull".equals(erro.getCode()) || "NotBlank".equals(erro.getCode())
                || "NotEmpty".equals(erro.getCode())) {
            return "REQUIRED";
        }
        if ("Size".equals(erro.getCode()) || "Length".equals(erro.getCode())) {
            return "INVALID_LENGTH";
        }
        if ("Min".equals(erro.getCode()) || "Max".equals(erro.getCode())
                || "DecimalMin".equals(erro.getCode()) || "DecimalMax".equals(erro.getCode())) {
            return "OUT_OF_RANGE";
        }
        return "INVALID_VALUE";
    }

    private String mensagemDe(FieldError erro) {
        return erro.getDefaultMessage() == null ? "Valor inválido." : erro.getDefaultMessage();
    }
}
