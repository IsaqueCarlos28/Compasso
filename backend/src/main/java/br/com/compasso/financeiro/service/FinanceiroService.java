package br.com.compasso.financeiro.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;

import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.dto.CobrancaBaixaRequest;
import br.com.compasso.financeiro.dto.CobrancaResponse;
import br.com.compasso.financeiro.dto.PlanoCreateRequest;
import br.com.compasso.financeiro.dto.PlanoPatchRequest;
import br.com.compasso.financeiro.dto.PlanoResponse;
import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.web.PageResponse;

/**
 * Regras do módulo financeiro: planos de pagamento e cobranças. As operações
 * resolvem o professor pela sessão autenticada, tratam aluno de outro professor
 * como inexistente (404) e restringem alterações ao escopo do proprietário.
 */
@Service
public class FinanceiroService {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");
    private static final Pattern MES_PATTERN = Pattern.compile("^([0-9]{4})-(0[1-9]|1[0-2])$");

    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final PlanoPagamentoRepository planoRepository;
    private final CobrancaRepository cobrancaRepository;
    private final Clock clock;

    public FinanceiroService(ProfessorService professorService,
            AlunoService alunoService,
            PlanoPagamentoRepository planoRepository,
            CobrancaRepository cobrancaRepository,
            Clock clock) {
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.planoRepository = planoRepository;
        this.cobrancaRepository = cobrancaRepository;
        this.clock = clock;
    }

    @Transactional
    public PlanoResponse criar(UUID usuarioId, UUID alunoId, PlanoCreateRequest requisicao) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obter(usuarioId, alunoId);

        if (planoRepository.findByAlunoIdAndProfessorIdAndEncerradoEmIsNull(alunoId, professor.getId()).isPresent()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "O aluno já possui um plano ativo. Para nova contratação, encerre o plano anterior.");
        }

        validarConfiguracao(requisicao.periodicidade(), requisicao.valor(), requisicao.inicioEm(), requisicao.diaVencimento(),
                requisicao.prazoVencimentoDias());

        PlanoPagamento plano = new PlanoPagamento(
                professor.getId(),
                aluno.getId(),
                requisicao.periodicidade(),
                requisicao.valor(),
                requisicao.inicioEm(),
                requisicao.diaVencimento(),
                requisicao.prazoVencimentoDias());

        return PlanoResponse.de(planoRepository.save(plano));
    }

    @Transactional(readOnly = true)
    public List<PlanoResponse> listar(UUID usuarioId, UUID alunoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        alunoService.obter(usuarioId, alunoId);

        return planoRepository.findByAlunoIdAndProfessorId(alunoId, professor.getId()).stream()
                .map(PlanoResponse::de)
                .toList();
    }

    @Transactional(readOnly = true)
    public PlanoResponse obter(UUID usuarioId, UUID planoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorId(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        return PlanoResponse.de(plano);
    }

    @Transactional
    public PlanoResponse atualizar(UUID usuarioId, UUID planoId, PlanoPatchRequest patch) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorId(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "As configurações de um plano encerrado são imutáveis.");
        }

        if (cobrancaRepository.existsByPlanoId(plano.getId())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "As configurações de um plano com cobranças não podem ser alteradas. Encerre-o e crie outro plano.");
        }

        boolean camposAlteraveis = patch.possui("periodicidade") || patch.possui("valor")
                || patch.possui("inicioEm") || patch.possui("diaVencimento") || patch.possui("prazoVencimentoDias");
        if (camposAlteraveis) {
            PeriodicidadePlano periodicidade = patch.getPeriodicidade() == null
                    ? plano.getPeriodicidade()
                    : PeriodicidadePlano.valueOf(patch.getPeriodicidade());
            plano.alterarConfiguracao(
                    periodicidade,
                    patch.getValor() == null ? plano.getValor() : patch.getValor(),
                    patch.getInicioEm() == null ? plano.getInicioEm() : patch.getInicioEm(),
                    patch.getDiaVencimento() == null ? plano.getDiaVencimento() : patch.getDiaVencimento(),
                    patch.getPrazoVencimentoDias() == null ? plano.getPrazoVencimentoDias() : patch.getPrazoVencimentoDias());
            validarConfiguracao(plano.getPeriodicidade(), plano.getValor(), plano.getInicioEm(), plano.getDiaVencimento(),
                    plano.getPrazoVencimentoDias());
        }

        return PlanoResponse.de(planoRepository.save(plano));
    }

    @Transactional
    public void encerrar(UUID usuarioId, UUID planoId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorId(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "O plano já está encerrado.");
        }

        plano.encerrar(LocalDate.now(clock.withZone(ZONA_CALENDARIO)));
        planoRepository.save(plano);
    }

    @Transactional(readOnly = true)
    public PageResponse<CobrancaResponse> listarCobrancas(UUID usuarioId,
            String mes,
            String status,
            UUID alunoId,
            Pageable pageable) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        LocalDate[] periodo = mes == null ? null : mesDo(mes);
        CobrancaStatus situacao = status == null ? null : statusDo(status);

        Specification<Cobranca> filtro = filtroDeListagem(professor.getId(), situacao, alunoId,
                periodo == null ? null : periodo[0], periodo == null ? null : periodo[1]);

        Page<Cobranca> pagina = cobrancaRepository.findAll(filtro, pageable);

        return PageResponse.de(pagina, CobrancaResponse::de);
    }

    /**
     * Monta a consulta dinâmica de cobranças do professor. Somente os filtros
     * informados entram na cláusula, evitando predicados opcionais em parâmetros
     * de SQL não tipados.
     */
    private Specification<Cobranca> filtroDeListagem(UUID professorId,
            CobrancaStatus status,
            UUID alunoId,
            LocalDate inicioEm,
            LocalDate fimEm) {
        return (raiz, consulta, criterio) -> {
            List<Predicate> predicados = new ArrayList<>();
            predicados.add(criterio.equal(raiz.get("professorId"), professorId));
            if (status != null) {
                predicados.add(criterio.equal(raiz.get("status"), status));
            }
            if (alunoId != null) {
                predicados.add(criterio.equal(raiz.get("alunoId"), alunoId));
            }
            if (inicioEm != null && fimEm != null) {
                predicados.add(criterio.between(raiz.get("vencimentoEm"), inicioEm, fimEm));
            }
            return criterio.and(predicados.toArray(new Predicate[0]));
        };
    }

    @Transactional(readOnly = true)
    public CobrancaResponse obterCobranca(UUID usuarioId, UUID cobrancaId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Cobranca cobranca = cobrancaRepository.findByIdAndProfessorId(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobranca não encontrada."));

        return CobrancaResponse.de(cobranca);
    }

    @Transactional
    public CobrancaResponse baixar(UUID usuarioId, UUID cobrancaId, CobrancaBaixaRequest requisicao) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Cobranca cobranca = cobrancaRepository.findByIdAndProfessorId(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobranca não encontrada."));

        if (cobranca.getStatus() != CobrancaStatus.PENDENTE) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A baixa só pode ser registrada para uma cobrança pendente.");
        }

        cobranca.baixar(requisicao.recebidoEm(), requisicao.formaPagamento());
        return CobrancaResponse.de(cobrancaRepository.save(cobranca));
    }

    @Transactional
    public void cancelar(UUID usuarioId, UUID cobrancaId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Cobranca cobranca = cobrancaRepository.findByIdAndProfessorId(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobranca não encontrada."));

        if (cobranca.getStatus() == CobrancaStatus.PAGO) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Uma cobrança paga não pode ser cancelada.");
        }
        if (cobranca.getStatus() == CobrancaStatus.CANCELADO) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Uma cobrança cancelada é imutável.");
        }

        cobranca.cancelar();
    }

    private LocalDate[] mesDo(String mes) {
        Matcher correspondencia = MES_PATTERN.matcher(mes);
        if (!correspondencia.matches()) {
            throw Exceptions.requisicaoInvalida("Informe o mês no formato YYYY-MM.", List.of(
                    new ValidationError("mes", "INVALID_FORMAT", "O mês deve estar no formato YYYY-MM.")));
        }

        LocalDate inicio = LocalDate.of(Integer.parseInt(correspondencia.group(1)), Integer.parseInt(correspondencia.group(2)), 1);
        LocalDate fim = inicio.plusMonths(1).minusDays(1);
        return new LocalDate[] {inicio, fim};
    }

    private CobrancaStatus statusDo(String status) {
        try {
            return CobrancaStatus.valueOf(status);
        } catch (IllegalArgumentException excecao) {
            throw Exceptions.requisicaoInvalida("A situação informada é inválida.", List.of(
                    new ValidationError("status", "INVALID_VALUE", "A situação deve ser PENDENTE, PAGO ou CANCELADO.")));
        }
    }

    private void validarConfiguracao(PeriodicidadePlano periodicidade,
            java.math.BigDecimal valor,
            LocalDate inicioEm,
            Integer diaVencimento,
            Integer prazoVencimentoDias) {
        if (periodicidade == PeriodicidadePlano.MENSAL) {
            if (diaVencimento == null || diaVencimento < 1 || diaVencimento > 28) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("diaVencimento", "INVALID_VALUE",
                                "Para periodicidade mensal o dia de vencimento deve ser informado entre 1 e 28.")));
            }
            if (prazoVencimentoDias != null) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("prazoVencimentoDias", "INVALID_VALUE",
                                "Para periodicidade mensal o prazo de vencimento não deve ser informado.")));
            }
        }
        if (periodicidade == PeriodicidadePlano.POR_AULA) {
            if (prazoVencimentoDias == null) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("prazoVencimentoDias", "REQUIRED",
                                "Para periodicidade por aula o prazo de vencimento é obrigatório.")));
            }
            if (diaVencimento != null) {
                throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", List.of(
                        new ValidationError("diaVencimento", "INVALID_VALUE",
                                "Para periodicidade por aula o dia de vencimento não deve ser informado.")));
            }
        }
    }
}
