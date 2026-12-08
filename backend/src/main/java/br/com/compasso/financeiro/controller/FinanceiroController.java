package br.com.compasso.financeiro.controller;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.compasso.financeiro.dto.CobrancaBaixaRequest;
import br.com.compasso.financeiro.dto.CobrancaCsv;
import br.com.compasso.financeiro.dto.CobrancaExportacaoRequest;
import br.com.compasso.financeiro.dto.CobrancaPrevistaResponse;
import br.com.compasso.financeiro.dto.CobrancaResponse;
import br.com.compasso.financeiro.dto.CobrancaResumoMensalResponse;
import br.com.compasso.financeiro.dto.PlanoCreateRequest;
import br.com.compasso.financeiro.dto.PlanoPatchRequest;
import br.com.compasso.financeiro.dto.PlanoResponse;
import br.com.compasso.financeiro.service.FinanceiroService;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.web.PageResponse;
import br.com.compasso.usuario.security.UsuarioAutenticado;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
public class FinanceiroController {

    private static final Set<String> CAMPOS_ORDENACAO = Set.of("id", "vencimentoEm", "periodoInicio", "periodoFim", "valor", "status");

    private final FinanceiroService financeiroService;

    public FinanceiroController(FinanceiroService financeiroService) {
        this.financeiroService = financeiroService;
    }

    @GetMapping("/alunos/{alunoId}/planos")
    public List<PlanoResponse> listarPlanos(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId) {

        return financeiroService.listar(usuario.id(), alunoId);
    }

    @PostMapping("/alunos/{alunoId}/planos")
    public ResponseEntity<PlanoResponse> criarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID alunoId,
            @Valid @RequestBody PlanoCreateRequest requisicao) {

        PlanoResponse resposta = financeiroService.criar(usuario.id(), alunoId, requisicao);
        return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
    }

    @GetMapping("/planos/{planoId}")
    public PlanoResponse obterPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId) {

        return financeiroService.obter(usuario.id(), planoId);
    }

    @PatchMapping(value = "/planos/{planoId}", consumes = "application/merge-patch+json")
    public PlanoResponse atualizarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId,
            @Valid @RequestBody PlanoPatchRequest patch) {

        return financeiroService.atualizar(usuario.id(), planoId, patch);
    }

    @GetMapping("/planos/{planoId}/cobrancas-previstas")
    public List<CobrancaPrevistaResponse> listarCobrancasPrevistas(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId,
            @RequestParam(defaultValue = "3") int quantidade) {

        return financeiroService.listarCobrancasPrevistas(usuario.id(), planoId, quantidade);
    }

    @PostMapping("/planos/{planoId}/encerramento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void encerrarPlano(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID planoId) {

        financeiroService.encerrar(usuario.id(), planoId);
    }

    @GetMapping("/cobrancas")
    public PageResponse<CobrancaResponse> listarCobrancas(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam(required = false) String mes,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) UUID alunoId,
            @RequestParam(required = false) String alunoNome,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable) {

        return financeiroService.listarCobrancas(usuario.id(), mes, status, alunoId, alunoNome, paginacaoPermitida(pageable));
    }

    /**
     * Mantem a ordenacao deterministica do contrato: apenas campos conhecidos
     * sao aceitos e o identificador entra como criterio secundario.
     */
    private Pageable paginacaoPermitida(Pageable pageable) {
        for (Sort.Order ordem : pageable.getSort()) {
            if (!CAMPOS_ORDENACAO.contains(ordem.getProperty())) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos sao invalidos.", List.of(
                        new ValidationError("sort", "INVALID_VALUE",
                                "A ordenacao permitida e por id, vencimentoEm, periodoInicio, periodoFim, valor ou status.")));
            }
        }

        Sort ordenacao = pageable.getSort();
        if (ordenacao.stream().noneMatch(ordem -> ordem.getProperty().equals("id"))) {
            ordenacao = ordenacao.and(Sort.by(Sort.Order.asc("id")));
        }

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), ordenacao);
    }

    @GetMapping("/cobrancas/resumo")
    public CobrancaResumoMensalResponse resumirCobrancas(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @RequestParam String mes) {

        return financeiroService.resumirMes(usuario.id(), mes);
    }

    @GetMapping("/cobrancas/{cobrancaId}")
    public CobrancaResponse obterCobranca(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID cobrancaId) {

        return financeiroService.obterCobranca(usuario.id(), cobrancaId);
    }

    @PostMapping("/cobrancas/{cobrancaId}/baixa")
    public CobrancaResponse baixarCobranca(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID cobrancaId,
            @Valid @RequestBody CobrancaBaixaRequest requisicao) {

        return financeiroService.baixar(usuario.id(), cobrancaId, requisicao);
    }

    @PostMapping("/cobrancas/{cobrancaId}/cancelamento")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelarCobranca(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @PathVariable UUID cobrancaId) {

        financeiroService.cancelar(usuario.id(), cobrancaId);
    }

    @PostMapping(value = "/cobrancas/exportacao", consumes = MediaType.APPLICATION_JSON_VALUE, produces = "text/csv")
    public ResponseEntity<byte[]> exportarCsv(
            @AuthenticationPrincipal UsuarioAutenticado usuario,
            @Valid @RequestBody CobrancaExportacaoRequest requisicao) {

        CobrancaCsv arquivo = financeiroService.exportarCsv(usuario.id(), requisicao.mes(), requisicao.senha());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(arquivo.nomeArquivo()).build().toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(arquivo.conteudo());
    }
}
