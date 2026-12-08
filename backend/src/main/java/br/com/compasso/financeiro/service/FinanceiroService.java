package br.com.compasso.financeiro.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.Predicate;

import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import java.math.BigDecimal;
import br.com.compasso.financeiro.dto.CobrancaBaixaRequest;
import br.com.compasso.financeiro.dto.CobrancaCsv;
import br.com.compasso.financeiro.dto.CobrancaExportacaoDados;
import br.com.compasso.financeiro.dto.CobrancaPrevistaResponse;
import br.com.compasso.financeiro.dto.CobrancaResponse;
import br.com.compasso.financeiro.dto.CobrancaResumoMensalResponse;
import br.com.compasso.financeiro.dto.PlanoCreateRequest;
import br.com.compasso.financeiro.dto.PlanoPagamentoExportacaoDados;
import br.com.compasso.financeiro.dto.PlanoPatchRequest;
import br.com.compasso.financeiro.dto.PlanoResponse;
import br.com.compasso.financeiro.entity.Cobranca;
import br.com.compasso.financeiro.entity.CobrancaStatus;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.agenda.repository.AulaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.uuid.UuidV7;
import br.com.compasso.usuario.service.AutenticacaoService;
import br.com.compasso.usuario.service.UsuarioService;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.normalization.TextoNormalizer;
import br.com.compasso.shared.web.PageResponse;

/**
 * Regras do módulo financeiro: planos de pagamento e cobranças. As operações
 * resolvem o professor pela sessão autenticada, tratam aluno de outro professor
 * como inexistente (404) e restringem alterações ao escopo do proprietário.
 */
@Service
public class FinanceiroService implements GeracaoCobrancaService {

    private static final Logger log = LoggerFactory.getLogger(FinanceiroService.class);
    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");
    private static final int QUANTIDADE_MAXIMA_PREVISTAS = 12;
    /**
     * Ciclos examinados a partir do primeiro ciclo relevante. O dobro do máximo retornável garante as 12
     * previsões mesmo quando os 12 ciclos seguintes já têm cobrança; além disso, dados anômalos não
     * provocam busca ilimitada. No limite, devolve o que encontrou, sem inventar ciclos.
     */
    private static final int LIMITE_BUSCA_CICLOS = QUANTIDADE_MAXIMA_PREVISTAS * 2;
    private static final Pattern MES_PATTERN = Pattern.compile("^([0-9]{4})-(0[1-9]|1[0-2])$");

    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final PlanoPagamentoRepository planoRepository;
    private final CobrancaRepository cobrancaRepository;
    private final ModalidadeAulaRepository modalidadeAulaRepository;
    private final AulaRepository aulaRepository;
    private final AutenticacaoService autenticacaoService;
    private final UsuarioService usuarioService;
    private final Clock clock;
    private final EntityManager entityManager;
    private final TransactionTemplate transacaoRequerNova;

    public FinanceiroService(ProfessorService professorService,
            AlunoService alunoService,
            PlanoPagamentoRepository planoRepository,
            CobrancaRepository cobrancaRepository,
            ModalidadeAulaRepository modalidadeAulaRepository,
            AulaRepository aulaRepository,
            AutenticacaoService autenticacaoService,
            UsuarioService usuarioService,
            Clock clock,
            EntityManager entityManager,
            PlatformTransactionManager transactionManager) {
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.planoRepository = planoRepository;
        this.cobrancaRepository = cobrancaRepository;
        this.modalidadeAulaRepository = modalidadeAulaRepository;
        this.aulaRepository = aulaRepository;
        this.autenticacaoService = autenticacaoService;
        this.usuarioService = usuarioService;
        this.clock = clock;
        this.entityManager = entityManager;
        TransactionTemplate template = new TransactionTemplate(transactionManager);
        template.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.transacaoRequerNova = template;
    }

    @Transactional
    public PlanoResponse criar(UUID usuarioId, UUID alunoId, PlanoCreateRequest requisicao) {
        // Ordem de bloqueios: conta -> aluno -> plano -> aula -> cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obterParaAtualizacao(usuarioId, alunoId);
        if (!aluno.isAtivo()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Aluno inativo não pode receber novos planos.");
        }
        if (requisicao.modalidadeId() == null) {
            throw Exceptions.requisicaoInvalida("A modalidade é obrigatória.",
                    List.of(new ValidationError("modalidadeId", "REQUIRED", "A modalidade deve ser informada.")));
        }
        if (!modalidadeAulaRepository.existsByIdAndProfessorId(requisicao.modalidadeId(), professor.getId())) {
            throw Exceptions.naoEncontrado("Modalidade não encontrada.");
        }
        if (planoRepository.findByAlunoIdAndProfessorIdAndModalidadeIdAndEncerradoEmIsNullForUpdate(alunoId, professor.getId(), requisicao.modalidadeId()).isPresent()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "O aluno já possui uma contratação ativa para esta modalidade.");
        }

        validarConfiguracao(requisicao.frequenciaCobranca(), requisicao.valor(), requisicao.inicioEm(), requisicao.diaVencimento(),
                requisicao.prazoVencimentoDias());
        if (requisicao.duracaoMinutos() == null || requisicao.duracaoMinutos() < 1) {
            throw Exceptions.requisicaoInvalida("A duração é obrigatória.",
                    List.of(new ValidationError("duracaoMinutos", "INVALID_VALUE", "A duração deve ser maior que zero.")));
        }
        // V8/T9.2: bloqueia inicioEm em período mensal já cobrado para mesmo aluno+modalidade (evita duplicidade financeira entre planos).
        if (requisicao.inicioEm() != null
                && cobrancaRepository.existsMensalCobradaNoPeriodo(professor.getId(), alunoId, requisicao.modalidadeId(), requisicao.inicioEm())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "O início informado cai em período mensal já cobrado para este aluno e modalidade. Encerre/ajuste o período antes de criar nova contratação.");
        }

        PlanoPagamento plano = new PlanoPagamento(
                professor.getId(),
                aluno.getId(),
                requisicao.modalidadeId(),
                requisicao.duracaoMinutos(),
                requisicao.frequenciaCobranca(),
                requisicao.valor(),
                requisicao.inicioEm(),
                requisicao.diaVencimento(),
                requisicao.prazoVencimentoDias());

        try {
            // flush imediato para capturar violação de unicidade dentro do try e não continuar após erro de constraint
            return PlanoResponse.de(planoRepository.saveAndFlush(plano));
        } catch (DataIntegrityViolationException e) {
            if (violacaoPlanoAtivoDuplicado(e)) {
                throw Exceptions.conflito(ErrorCodes.CONFLICT, "O aluno já possui uma contratação ativa para esta modalidade.");
            }
            throw e; // outras violações de integridade não são convertidas em conflito de plano ativo
        }
    }

    private boolean violacaoPlanoAtivoDuplicado(DataIntegrityViolationException e) {
        Throwable atual = e;
        while (atual != null) {
            if (atual instanceof org.hibernate.exception.ConstraintViolationException cve) {
                if ("23505".equals(cve.getSQLState()) && "uq_plano_ativo_por_aluno_modalidade".equals(cve.getConstraintName())) {
                    return true;
                }
            }
            String msg = atual.getMessage();
            if (msg != null && msg.contains("uq_plano_ativo_por_aluno_modalidade")) {
                return true;
            }
            atual = atual.getCause();
        }
        return false;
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
        // Ordem de bloqueios: conta → plano.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "As configurações de um plano encerrado são imutáveis.");
        }

        if (cobrancaRepository.existsByPlanoId(plano.getId())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "As configurações de um plano com cobranças não podem ser alteradas. Encerre-o e crie outro plano.");
        }

        boolean camposAlteraveis = patch.possui("frequenciaCobranca") || patch.possui("valor")
                || patch.possui("inicioEm") || patch.possui("diaVencimento") || patch.possui("prazoVencimentoDias")
                || patch.possui("duracaoMinutos");
        if (camposAlteraveis) {
            // Compute final state without modifying entity first
            PeriodicidadePlano periodicidadeFinal = plano.getPeriodicidade();
            if (patch.possui("frequenciaCobranca")) {
                if (patch.getFrequenciaCobranca() == null) {
                    throw Exceptions.requisicaoInvalida("A periodicidade não pode ser nula.",
                            List.of(new ValidationError("frequenciaCobranca", "INVALID_VALUE",
                                    "A frequência de cobrança deve ser informada.")));
                }
                periodicidadeFinal = PeriodicidadePlano.valueOf(patch.getFrequenciaCobranca());
            }
            BigDecimal valorFinal = plano.getValor();
            if (patch.possui("valor")) {
                if (patch.getValor() == null) {
                    throw Exceptions.requisicaoInvalida("O valor não pode ser nulo.",
                            List.of(new ValidationError("valor", "INVALID_VALUE",
                                    "O valor deve ser informado.")));
                }
                valorFinal = patch.getValor();
            }
            LocalDate inicioFinal = plano.getInicioEm();
            if (patch.possui("inicioEm")) {
                if (patch.getInicioEm() == null) {
                    throw Exceptions.requisicaoInvalida("A data de início não pode ser nula.",
                            List.of(new ValidationError("inicioEm", "INVALID_VALUE",
                                    "A data de início deve ser informada.")));
                }
                inicioFinal = patch.getInicioEm();
            }
            Integer diaVencimentoFinal = plano.getDiaVencimento();
            if (patch.possui("diaVencimento")) {
                // Present with null clears the value
                diaVencimentoFinal = patch.getDiaVencimento();
            }
            Integer prazoFinal = plano.getPrazoVencimentoDias();
            if (patch.possui("prazoVencimentoDias")) {
                // Present with null clears the value
                prazoFinal = patch.getPrazoVencimentoDias();
            }
            Integer duracaoFinal = plano.getDuracaoMinutos();
            if (patch.possui("duracaoMinutos")) {
                if (patch.getDuracaoMinutos() == null || patch.getDuracaoMinutos() < 1) {
                    throw Exceptions.requisicaoInvalida("A duração é obrigatória.",
                            List.of(new ValidationError("duracaoMinutos", "INVALID_VALUE", "A duração deve ser maior que zero.")));
                }
                duracaoFinal = patch.getDuracaoMinutos();
            }
            // Validate final state before applying
            validarConfiguracao(periodicidadeFinal, valorFinal, inicioFinal, diaVencimentoFinal, prazoFinal);
            plano.alterarConfiguracao(periodicidadeFinal, valorFinal, inicioFinal, diaVencimentoFinal, prazoFinal, duracaoFinal);
        }

        return PlanoResponse.de(planoRepository.save(plano));
    }

    @Transactional
    public void encerrar(UUID usuarioId, UUID planoId) {
        // Ordem de bloqueios: conta -> plano.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "O plano já está encerrado.");
        }

        java.time.Instant agora = clock.instant();
        if (aulaRepository.existsFuturaNaoCanceladaByPlanoId(professor.getId(), planoId, agora)) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "Não é possível encerrar a contratação enquanto houver aulas futuras não canceladas. Cancele ou remarque essas aulas antes de tentar novamente.");
        }

        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        LocalDate dataEncerramento = hoje.isBefore(plano.getInicioEm()) ? plano.getInicioEm() : hoje;
        plano.encerrar(dataEncerramento);
        planoRepository.save(plano);
    }

    @Transactional(readOnly = true)
    public PageResponse<CobrancaResponse> listarCobrancas(UUID usuarioId,
            String mes,
            String status,
            UUID alunoId,
            String alunoNome,
            Pageable pageable) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        LocalDate[] periodo = mes == null ? null : mesDo(mes);
        CobrancaStatus situacao = status == null ? null : statusDo(status);
        String alunoNomeFiltro = TextoNormalizer.opcional(alunoNome);

        Specification<Cobranca> filtro = filtroDeListagem(professor.getId(), situacao, alunoId, alunoNomeFiltro,
                periodo == null ? null : periodo[0], periodo == null ? null : periodo[1]);

        Page<Cobranca> pagina = cobrancaRepository.findAll(filtro, pageable);

        return PageResponse.de(pagina, c -> toResponse(usuarioId, c));
    }

    @Transactional(readOnly = true)
    public CobrancaResumoMensalResponse resumirMes(UUID usuarioId, String mes) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        LocalDate[] periodo = mesDo(mes);
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));

        BigDecimal totalRecebido = cobrancaRepository.somarRecebidoPorMes(
                professor.getId(), periodo[0], periodo[1]);
        if (totalRecebido == null) {
            totalRecebido = BigDecimal.ZERO;
        }

        CobrancaRepository.ResumoDistribuicaoVencimentoProjection distribuicao =
                cobrancaRepository.resumirDistribuicaoVencimentoPorMes(
                        professor.getId(), periodo[0], periodo[1], hoje);

        long quantidadeCobrancasEmAtraso = cobrancaRepository.contarEmAtrasoAtuais(professor.getId(), hoje);

        CobrancaResumoMensalResponse.DistribuicaoVencimentoResumo distribuicaoVencimento =
                new CobrancaResumoMensalResponse.DistribuicaoVencimentoResumo(
                        situacaoResumo(distribuicao == null ? 0 : distribuicao.getPagoQuantidade(),
                                distribuicao == null ? null : distribuicao.getPagoValorTotal()),
                        situacaoResumo(distribuicao == null ? 0 : distribuicao.getPendenteQuantidade(),
                                distribuicao == null ? null : distribuicao.getPendenteValorTotal()),
                        situacaoResumo(distribuicao == null ? 0 : distribuicao.getEmAtrasoQuantidade(),
                                distribuicao == null ? null : distribuicao.getEmAtrasoValorTotal()));

        return new CobrancaResumoMensalResponse(mes, totalRecebido, distribuicaoVencimento, quantidadeCobrancasEmAtraso);
    }

    private CobrancaResumoMensalResponse.SituacaoQuantidadeValor situacaoResumo(long quantidade, BigDecimal valorTotal) {
        return new CobrancaResumoMensalResponse.SituacaoQuantidadeValor(
                quantidade, valorTotal == null ? BigDecimal.ZERO : valorTotal);
    }

    private CobrancaResponse toResponse(UUID usuarioId, Cobranca cobranca) {
        String alunoNome;
        try {
            alunoNome = alunoService.obter(usuarioId, cobranca.getAlunoId()).getNome();
        } catch (Exception e) {
            alunoNome = "Aluno";
        }
        String modalidadeNome = cobrancaRepository.findModalidadeNomeByCobrancaId(cobranca.getId()).orElse("Modalidade");
        return CobrancaResponse.de(cobranca, clock, alunoNome, modalidadeNome);
    }

    /**
     * Monta a consulta dinâmica de cobranças do professor. Somente os filtros
     * informados entram na cláusula, evitando predicados opcionais em parâmetros
     * de SQL não tipados.
     */
    private Specification<Cobranca> filtroDeListagem(UUID professorId,
            CobrancaStatus status,
            UUID alunoId,
            String alunoNome,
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
            if (alunoNome != null) {
                jakarta.persistence.criteria.Subquery<UUID> sub = consulta.subquery(UUID.class);
                jakarta.persistence.criteria.Root<br.com.compasso.aluno.entity.Aluno> aluno = sub.from(br.com.compasso.aluno.entity.Aluno.class);
                sub.select(aluno.get("id"))
                        .where(
                                criterio.equal(aluno.get("professorId"), professorId),
                                criterio.like(criterio.lower(aluno.get("nome")), "%" + alunoNome.toLowerCase() + "%"));
                predicados.add(raiz.get("alunoId").in(sub));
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
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobrança não encontrada."));

        return toResponse(usuarioId, cobranca);
    }

    @Transactional
    public CobrancaResponse baixar(UUID usuarioId, UUID cobrancaId, CobrancaBaixaRequest requisicao) {
        // Ordem de bloqueios: conta → plano → aula → cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        // Step 1: Busca cobrança para obter plano/aula (escopo do professor).
        Cobranca cobrancaInicial = cobrancaRepository.findByIdAndProfessorId(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobrança não encontrada."));

        // Step 2: Lock do plano primeiro (ordem de aplicação: conta → plano → aula → cobrança).
        planoRepository.findByIdAndProfessorIdForUpdate(cobrancaInicial.getPlanoId(), professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        // Step 3 (Aula): tentativa de lock explícito no banco entre Plano e Cobrança quando aplicável
        // (integração mínima sem dependência Java do módulo Agenda). Revalida vínculo após locks.
        bloquearAulaSeAplicavel(cobrancaInicial.getAulaId(), cobrancaInicial.getAlunoId(), professor.getId());

        // Step 4: Lock da cobrança.
        Cobranca cobranca = cobrancaRepository.findByIdAndProfessorIdForUpdate(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobrança não encontrada."));
        entityManager.refresh(cobranca, LockModeType.PESSIMISTIC_WRITE);
        if (!java.util.Objects.equals(cobranca.getAulaId(), cobrancaInicial.getAulaId())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A cobrança foi alterada durante a operação.");
        }

        // Step 5: Revalidate after locks
        if (cobranca.getStatus() != CobrancaStatus.PENDENTE) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A baixa só pode ser registrada para uma cobrança pendente.");
        }

        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        if (requisicao.recebidoEm().isAfter(hoje)) {
            throw Exceptions.requisicaoInvalida("A data de recebimento não pode ser futura.",
                    List.of(new ValidationError("recebidoEm", "INVALID_VALUE",
                            "A data de recebimento não pode ser posterior à data atual.")));
        }
        cobranca.baixar(requisicao.recebidoEm(), requisicao.formaPagamento());
        return toResponse(usuarioId, cobrancaRepository.save(cobranca));
    }

    @Transactional
    public void cancelar(UUID usuarioId, UUID cobrancaId) {
        // Ordem de bloqueios: conta → plano → aula → cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        // Step 1: Busca cobrança para obter plano/aula (escopo do professor).
        Cobranca cobrancaInicial = cobrancaRepository.findByIdAndProfessorId(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobrança não encontrada."));

        // Step 2: Lock do plano primeiro (ordem de aplicação: conta → plano → aula → cobrança).
        planoRepository.findByIdAndProfessorIdForUpdate(cobrancaInicial.getPlanoId(), professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));

        // Step 3 (Aula): tentativa de lock explícito no banco entre Plano e Cobrança quando aplicável
        // (integração mínima sem dependência Java do módulo Agenda). Revalida vínculo após locks.
        bloquearAulaSeAplicavel(cobrancaInicial.getAulaId(), cobrancaInicial.getAlunoId(), professor.getId());

        // Step 4: Lock da cobrança.
        Cobranca cobranca = cobrancaRepository.findByIdAndProfessorIdForUpdate(cobrancaId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Cobrança não encontrada."));
        entityManager.refresh(cobranca, LockModeType.PESSIMISTIC_WRITE);
        if (!java.util.Objects.equals(cobranca.getAulaId(), cobrancaInicial.getAulaId())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A cobrança foi alterada durante a operação.");
        }

        // Step 4: Revalidate after locks
        if (cobranca.getStatus() == CobrancaStatus.PAGO) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Uma cobrança paga não pode ser cancelada.");
        }
        if (cobranca.getStatus() == CobrancaStatus.CANCELADO) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Uma cobrança cancelada é imutável.");
        }

        cobranca.cancelar();
        cobrancaRepository.save(cobranca);
    }

    @Override
    public void gerarCobrancasMensais() {
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        List<PlanoPagamento> planosAtivos = planoRepository.findByFrequenciaCobrancaAndEncerradoEmIsNull(PeriodicidadePlano.MENSAL);

        List<String> falhas = new ArrayList<>();
        for (PlanoPagamento planoResumo : planosAtivos) {
            UUID planoId = planoResumo.getId();
            UUID professorId = planoResumo.getProfessorId();
            try {
                transacaoRequerNova.executeWithoutResult(
                        status -> gerarCobrancasMensaisParaPlano(planoId, professorId, hoje));
            } catch (RuntimeException ex) {
                String detalhe = "planoId=" + planoId + ", professorId=" + professorId;
                log.error("Falha ao gerar cobranças mensais para {}.", detalhe, ex);
                falhas.add(detalhe + ": " + ex.getMessage());
            }
        }

        if (!falhas.isEmpty()) {
            throw new IllegalStateException(
                    "Falha ao gerar cobranças mensais para " + falhas.size() + " plano(s): " + String.join(" | ", falhas));
        }
    }

    private void gerarCobrancasMensaisParaPlano(UUID planoId, UUID professorId, LocalDate hoje) {
        // Rotina automática: serializa com encerramento de conta (RF44) sem aplicar a guarda 409
        // de endpoints do professor. Ordem: conta → plano → cobrança.
        Professor professor = professorService.obterPorId(professorId);
        br.com.compasso.usuario.entity.Usuario usuario = usuarioService.obterPorIdParaAtualizacao(professor.getIdUsuario());
        if (usuario.isContaEncerrada()) {
            return;
        }

        // Lock plano after conta (order: conta → plano → cobrança)
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(planoId, professorId).orElse(null);
        if (plano == null || plano.getEncerradoEm() != null || plano.getPeriodicidade() != PeriodicidadePlano.MENSAL) {
            return;
        }

        // Calculate all missing billing cycles up to today, anchored on original plan start date
        int cycleNumber = 0;
        while (true) {
            CicloMensal ciclo = cicloMensal(plano, cycleNumber);
            if (ciclo.inicio().isAfter(hoje)) {
                break;
            }

            // Inserção atômica e idempotente: evita abortar a transação em conflito de unicidade esperado.
            // A verificação prévia é otimização; o ON CONFLICT garante segurança sob concorrência.
            if (!cobrancaRepository.existsByPlanoIdAndPeriodoInicio(plano.getId(), ciclo.inicio())) {
                cobrancaRepository.inserirMensalSeNaoExistir(
                        UuidV7.generate(),
                        plano.getProfessorId(),
                        plano.getAlunoId(),
                        plano.getId(),
                        plano.getValor(),
                        ciclo.vencimento(),
                        ciclo.inicio(),
                        ciclo.fim(),
                        CobrancaStatus.PENDENTE.valorBanco());
            }

            cycleNumber++;
        }
    }

    /** Ciclo mensal de um plano: período e vencimento, ancorados na data original de início. */
    private record CicloMensal(LocalDate inicio, LocalDate fim, LocalDate vencimento) {
    }

    private CicloMensal cicloMensal(PlanoPagamento plano, int numeroDoCiclo) {
        LocalDate anchor = plano.getInicioEm();
        LocalDate inicio = anchor.plusMonths(numeroDoCiclo);
        LocalDate fim = anchor.plusMonths(numeroDoCiclo + 1L).minusDays(1);
        return new CicloMensal(inicio, fim, calcularVencimentoMensal(plano, inicio));
    }

    /**
     * Previsão somente leitura dos próximos ciclos mensais ainda sem cobrança gerada. Não grava nada, não
     * trava a conta e usa a mesma regra de ciclos e vencimento do job. Plano por aula ou encerrado não tem previsão.
     */
    @Transactional(readOnly = true)
    public List<CobrancaPrevistaResponse> listarCobrancasPrevistas(UUID usuarioId, UUID planoId, int quantidade) {
        if (quantidade < 1 || quantidade > QUANTIDADE_MAXIMA_PREVISTAS) {
            throw Exceptions.requisicaoInvalida("A quantidade informada é inválida.", List.of(
                    new ValidationError("quantidade", "INVALID_VALUE",
                            "A quantidade deve estar entre 1 e " + QUANTIDADE_MAXIMA_PREVISTAS + ".")));
        }
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        PlanoPagamento plano = planoRepository.findByIdAndProfessorId(planoId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));
        if (plano.getEncerradoEm() != null || plano.getPeriodicidade() != PeriodicidadePlano.MENSAL) {
            return List.of();
        }

        List<CobrancaPrevistaResponse> previstas = new ArrayList<>();
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        int primeiroCiclo = primeiroCicloRelevante(plano, hoje);
        LocalDate primeiroInicio = cicloMensal(plano, primeiroCiclo).inicio();
        LocalDate ultimoInicio = cicloMensal(plano, primeiroCiclo + LIMITE_BUSCA_CICLOS - 1).inicio();
        Set<LocalDate> ciclosComCobranca = new HashSet<>(cobrancaRepository
                .findPeriodosInicioByPlanoIdAndPeriodoInicioBetween(plano.getId(), primeiroInicio, ultimoInicio));

        for (int numeroDoCiclo = primeiroCiclo;
                numeroDoCiclo < primeiroCiclo + LIMITE_BUSCA_CICLOS && previstas.size() < quantidade;
                numeroDoCiclo++) {
            CicloMensal ciclo = cicloMensal(plano, numeroDoCiclo);
            if (!ciclosComCobranca.contains(ciclo.inicio())) {
                previstas.add(new CobrancaPrevistaResponse(ciclo.inicio(), ciclo.fim(), ciclo.vencimento(), plano.getValor()));
            }
        }
        return previstas;
    }

    /**
     * Índice do ciclo que contém hoje (ou 0 se o plano ainda não começou). Ciclos anteriores são históricos:
     * a rotina diária já os teria gerado, e um ciclo passado sem cobrança não deve parecer previsão futura.
     * O índice é ancorado em {@code inicioEm}, não no mês do calendário: com início em 31/01 e hoje 15/02,
     * o ciclo que contém hoje ainda é o primeiro (31/01 a 27/02).
     */
    private int primeiroCicloRelevante(PlanoPagamento plano, LocalDate hoje) {
        LocalDate inicio = plano.getInicioEm();
        if (inicio.isAfter(hoje)) {
            return 0;
        }
        int meses = (int) ChronoUnit.MONTHS.between(YearMonth.from(inicio), YearMonth.from(hoje));
        if (inicio.plusMonths(meses).isAfter(hoje)) {
            meses--;
        }
        return Math.max(meses, 0);
    }

    /**
     * Vencimento mensal: primeira data com o dia configurado igual ou posterior ao início do ciclo. Se o dia
     * configurado, no mês do início do ciclo, cair antes do início do ciclo, usa o mesmo dia no mês seguinte
     * (com ajuste de fim de mês). Assim a cobrança nunca nasce vencida e o primeiro vencimento nunca antecede o
     * início do plano.
     */
    private LocalDate calcularVencimentoMensal(PlanoPagamento plano, LocalDate cicloInicio) {
        int diaVencimento = plano.getDiaVencimento() != null ? plano.getDiaVencimento() : 1;
        YearMonth mes = YearMonth.from(cicloInicio);
        LocalDate vencimento = mes.atDay(Math.min(diaVencimento, mes.lengthOfMonth()));
        if (vencimento.isBefore(cicloInicio)) {
            YearMonth proximoMes = mes.plusMonths(1);
            vencimento = proximoMes.atDay(Math.min(diaVencimento, proximoMes.lengthOfMonth()));
        }
        return vencimento;
    }

    @Override
    @Transactional
    public void gerarCobrancaPorAula(UUID professorId, UUID alunoId, UUID planoId, UUID aulaId, LocalDate dataAula) {
        // Ordem na aplicação: Plano -> Aula (quando aplicável) -> Cobrança.
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(planoId, professorId).orElse(null);
        if (plano == null || !plano.getAlunoId().equals(alunoId)) {
            throw Exceptions.naoEncontrado("Plano não encontrado.");
        }
        if (plano.getEncerradoEm() != null || plano.getFrequenciaCobranca() != PeriodicidadePlano.POR_AULA) {
            return; // plano encerrado ou não é por aula
        }

        bloquearAulaSeAplicavel(aulaId, alunoId, professorId);

        // Não duplicar cobrança para a mesma aula.
        if (cobrancaRepository.existsByAulaId(aulaId)) {
            return;
        }

        int prazo = plano.getPrazoVencimentoDias() != null ? plano.getPrazoVencimentoDias() : 0;
        LocalDate vencimento = dataAula.plusDays(prazo);

        cobrancaRepository.inserirPorAulaSeNaoExistir(
                UuidV7.generate(),
                professorId,
                alunoId,
                plano.getId(),
                aulaId,
                plano.getValor(),
                vencimento,
                dataAula,
                dataAula,
                CobrancaStatus.PENDENTE.valorBanco());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PrevisaoCobrancaAula> preverCobrancasPorAula(UUID professorId, UUID alunoId, UUID planoId, List<LocalDate> datasAula) {
        PlanoPagamento plano = planoRepository.findByIdAndProfessorId(planoId, professorId).orElse(null);
        if (plano == null || !plano.getAlunoId().equals(alunoId) || plano.getFrequenciaCobranca() != PeriodicidadePlano.POR_AULA || datasAula.isEmpty()) {
            return List.of();
        }

        int prazo = plano.getPrazoVencimentoDias() != null ? plano.getPrazoVencimentoDias() : 0;
        return datasAula.stream()
                .map(dataAula -> new PrevisaoCobrancaAula(dataAula, plano.getValor(), dataAula.plusDays(prazo)))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<CobrancaAulaResumo> consultarCobrancaDaAula(UUID professorId, UUID aulaId) {
        return cobrancaRepository.findAtivaByAulaIdAndProfessorId(aulaId, professorId)
                .map(cobranca -> new CobrancaAulaResumo(
                        cobranca.getStatus().toString(),
                        cobranca.getValor(),
                        cobranca.getVencimentoEm()));
    }

    @Override
    @Transactional
    public void bloquearPlanoRelacionadoAAula(UUID professorId, UUID alunoId, UUID aulaId) {
        Optional<Cobranca> pendente = cobrancaRepository.findPendenteByAulaIdAndProfessorId(aulaId, professorId);
        if (pendente.isPresent()) {
            planoRepository.findByIdAndProfessorIdForUpdate(pendente.get().getPlanoId(), professorId)
                    .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));
            return;
        }

        // V8: sem plano de cobrança pendente, o caller deve bloquear o plano específico da aula.
    }

    @Override
    @Transactional
    public void bloquearPlanoDoAluno(UUID professorId, UUID alunoId, UUID planoId) {
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(planoId, professorId).orElse(null);
        if (plano == null || !plano.getAlunoId().equals(alunoId)) {
            throw Exceptions.naoEncontrado("Plano não encontrado.");
        }
    }

    @Override
    @Transactional
    public void ajustarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId, LocalDate novaDataAula) {
        Cobranca pendenteInicial = cobrancaRepository.findPendenteByAulaIdAndProfessorId(aulaId, professorId)
                .orElse(null);
        if (pendenteInicial == null) {
            return;
        }

        // Ordem: plano (da cobrança pendente) → aula → cobrança.
        PlanoPagamento plano = planoRepository.findByIdAndProfessorIdForUpdate(pendenteInicial.getPlanoId(), professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));
        bloquearAulaSeAplicavel(aulaId, alunoId, professorId);

        Cobranca pendente = cobrancaRepository.findPendenteByAulaIdAndProfessorIdForUpdate(aulaId, professorId)
                .orElse(null);
        if (pendente != null) {
            entityManager.refresh(pendente, LockModeType.PESSIMISTIC_WRITE);
        }
        if (pendente == null || plano.getPeriodicidade() != PeriodicidadePlano.POR_AULA) {
            return;
        }

        int prazo = plano.getPrazoVencimentoDias() != null ? plano.getPrazoVencimentoDias() : 0;
        pendente.ajustarPeriodoEVencimento(novaDataAula, novaDataAula, novaDataAula.plusDays(prazo));
        cobrancaRepository.save(pendente);
    }

    @Override
    @Transactional
    public void cancelarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId) {
        Cobranca pendenteInicial = cobrancaRepository.findPendenteByAulaIdAndProfessorId(aulaId, professorId)
                .orElse(null);
        if (pendenteInicial == null) {
            return;
        }

        // Ordem: plano (da cobrança pendente) → aula → cobrança.
        planoRepository.findByIdAndProfessorIdForUpdate(pendenteInicial.getPlanoId(), professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Plano não encontrado."));
        bloquearAulaSeAplicavel(aulaId, alunoId, professorId);

        Cobranca pendente = cobrancaRepository.findPendenteByAulaIdAndProfessorIdForUpdate(aulaId, professorId)
                .orElse(null);
        if (pendente != null) {
            entityManager.refresh(pendente, LockModeType.PESSIMISTIC_WRITE);
        }
        if (pendente == null) {
            return;
        }

        pendente.cancelar();
        cobrancaRepository.save(pendente);
    }

    /**
     * Bloqueia todos os planos do aluno na ordem de plano (aluno → plano → aula → cobrança).
     * Usado pela inativação para garantir que nenhuma operação financeira concorrente
     * ultrapasse o bloqueio antes das aulas.
     */
    @Transactional
    public void bloquearPlanosDoAluno(UUID professorId, UUID alunoId) {
        planoRepository.findByAlunoIdAndProfessorIdForUpdate(alunoId, professorId);
    }

    @Transactional(readOnly = true)
    public InativacaoCobrancasResumo contarCobrancasParaInativacao(UUID professorId, List<UUID> aulaIds) {
        if (aulaIds == null || aulaIds.isEmpty()) {
            return new InativacaoCobrancasResumo(0, 0);
        }
        int pendentes = cobrancaRepository.findPendentesByAulaIds(professorId, aulaIds).size();
        int pagas = cobrancaRepository.findPagasByAulaIds(professorId, aulaIds).size();
        return new InativacaoCobrancasResumo(pendentes, pagas);
    }

    /**
     * Cancela cobranças pendentes vinculadas às aulas canceladas pela inativação.
     * Pressupõe aluno e planos já bloqueados e aulas já bloqueadas/canceladas na
     * mesma transação.
     */
    @Transactional
    public int cancelarCobrancasPendentesPorAulasParaInativacao(UUID professorId, UUID alunoId, List<UUID> aulaIds) {
        if (aulaIds == null || aulaIds.isEmpty()) {
            return 0;
        }
        List<UUID> idsOrdenados = aulaIds.stream().distinct().sorted().toList();
        int canceladas = 0;
        for (UUID aulaId : idsOrdenados) {
            bloquearAulaSeAplicavel(aulaId, alunoId, professorId);
            Cobranca pendente = cobrancaRepository.findPendenteByAulaIdAndProfessorIdForUpdate(aulaId, professorId)
                    .orElse(null);
            if (pendente != null) {
                entityManager.refresh(pendente, LockModeType.PESSIMISTIC_WRITE);
            }
            if (pendente != null && pendente.getStatus() == CobrancaStatus.PENDENTE) {
                pendente.cancelar();
                cobrancaRepository.save(pendente);
                canceladas++;
            }
        }
        return canceladas;
    }

    /** Encerra o plano ativo do aluno, se houver, durante a inativação. */
    @Transactional
    public void encerrarPlanoAtivoParaInativacao(UUID professorId, UUID alunoId, LocalDate dataEncerramento) {
        PlanoPagamento plano = planoRepository.findByAlunoIdAndProfessorIdAndEncerradoEmIsNullForUpdate(alunoId, professorId)
                .orElse(null);
        if (plano != null && plano.getEncerradoEm() == null) {
            LocalDate dataEfetiva = dataEncerramento.isBefore(plano.getInicioEm()) ? plano.getInicioEm() : dataEncerramento;
            plano.encerrar(dataEfetiva);
            planoRepository.save(plano);
        }
    }

    @Transactional(readOnly = true)
    public long contarCobrancasDoAluno(UUID professorId, UUID alunoId) {
        return cobrancaRepository.countByProfessorIdAndAlunoId(professorId, alunoId);
    }

    /**
     * Bloqueia todas as cobranças do aluno (qualquer estado) e limpa descrições
     * textuais para a anonimização (RF40). O chamador deve garantir a ordem de
     * locks aluno → plano → aula → cobrança na mesma transação. A limpeza de
     * descrição em cobrança cancelada é permitida por exceção controlada no banco
     * (V7), restrita à transição não nulo -> NULL sem alterar outros campos.
     */
    @Transactional
    public void limparDescricoesParaAnonimizacao(UUID professorId, UUID alunoId) {
        List<Cobranca> cobrancas = cobrancaRepository.findByProfessorIdAndAlunoIdForUpdate(professorId, alunoId);
        for (Cobranca cobranca : cobrancas) {
            if (cobranca.getDescricao() == null) {
                continue;
            }
            cobranca.limparDescricao();
        }
        if (!cobrancas.isEmpty()) {
            cobrancaRepository.saveAll(cobrancas);
        }
    }

    private void bloquearAulaSeAplicavel(UUID aulaId, UUID alunoId, UUID professorId) {
        if (aulaId == null) {
            return;
        }
        // Integração mínima: lock da linha da aula para aproximar a ordem Plano → Aula → Cobrança na aplicação.
        // Sem módulo Agenda integrado, a validação completa de pertencimento/estado é delegada às triggers do banco.
        List<?> resultado = entityManager.createNativeQuery(
                        "SELECT id_aula FROM aula WHERE id_aula = :aulaId AND aluno_id = :alunoId AND professor_id = :professorId FOR UPDATE")
                .setParameter("aulaId", aulaId)
                .setParameter("alunoId", alunoId)
                .setParameter("professorId", professorId)
                .getResultList();
        if (resultado.isEmpty()) {
            throw Exceptions.naoEncontrado("Aula não encontrada.");
        }
    }

    /** Exportação RF44: todos os planos do professor, ativos e encerrados, ordem determinística. */
    @Transactional(readOnly = true)
    public List<PlanoPagamentoExportacaoDados> listarPlanosParaExportacao(UUID professorId) {
        return planoRepository.listarDadosExportacaoPorProfessorId(professorId);
    }

    /** Exportação RF44: todas as cobranças do professor, qualquer status persistido, ordem determinística. */
    @Transactional(readOnly = true)
    public List<CobrancaExportacaoDados> listarCobrancasParaExportacao(UUID professorId) {
        return cobrancaRepository.listarDadosExportacaoPorProfessorId(professorId);
    }

    /** Exporta cobranças pagas de um mês em CSV após confirmar a senha (RF39). */
    @Transactional(readOnly = true)
    public CobrancaCsv exportarCsv(UUID usuarioId, String mes, String senha) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);

        if (!autenticacaoService.confirmarSenha(usuarioId, senha)) {
            throw Exceptions.acessoNegado(ErrorCodes.FORBIDDEN, "Senha inválida.");
        }

        LocalDate[] periodo = mesDo(mes);
        List<Cobranca> cobrancas = cobrancaRepository.buscarPagasPorMes(
                professor.getId(), periodo[0], periodo[1]);

        // Build CSV with approved columns in exact order
        StringBuilder csv = new StringBuilder();
        // BOM UTF-8
        csv.append("\uFEFF");
        csv.append("Aluno,Valor,Vencimento,Recebimento,Período inicial,Período final,Forma de pagamento,Descrição\r\n");
        for (Cobranca c : cobrancas) {
            String nomeAluno;
            try {
                Aluno aluno = alunoService.obter(usuarioId, c.getAlunoId());
                nomeAluno = aluno.getNome();
            } catch (br.com.compasso.shared.error.ApiException e) {
                if (ErrorCodes.NOT_FOUND.equals(e.code())) {
                    // Situação esperada apenas se o vínculo estiver inconsistente; preserva isolamento sem expor UUID.
                    nomeAluno = "";
                } else {
                    throw e;
                }
            }
            csv.append(csvEscape(nomeAluno)).append(",");
            csv.append(csvEscape(c.getValor().setScale(2, java.math.RoundingMode.UNNECESSARY).toPlainString())).append(",");
            csv.append(csvEscape(c.getVencimentoEm().toString())).append(",");
            csv.append(csvEscape(c.getDataPagamento() != null ? c.getDataPagamento().toString() : "")).append(",");
            csv.append(csvEscape(c.getPeriodoInicio() != null ? c.getPeriodoInicio().toString() : "")).append(",");
            csv.append(csvEscape(c.getPeriodoFim() != null ? c.getPeriodoFim().toString() : "")).append(",");
            csv.append(csvEscape(c.getFormaPagamento() != null ? c.getFormaPagamento() : "")).append(",");
            csv.append(csvEscape(c.getDescricao() != null ? c.getDescricao() : "")).append("\r\n");
        }

        String nomeArquivo = "cobrancas-" + mes + ".csv";
        byte[] conteudo = csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return new CobrancaCsv(nomeArquivo, conteudo);
    }

    /** Escapes a value for CSV (RFC 4180) and neutralizes spreadsheet formulas. */
    private String csvEscape(String value) {
        if (value == null) return "";
        // Neutralize CSV/formula injection, including values with leading whitespace before dangerous prefixes.
        String trimmed = value.stripLeading();
        if (!trimmed.isEmpty()) {
            char primeiro = trimmed.charAt(0);
            if (primeiro == '=' || primeiro == '+' || primeiro == '-' || primeiro == '@' || primeiro == '\t' || primeiro == '\r') {
                value = "'" + value;
            }
        }
        // RFC 4180 escaping
        if (value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r")) {
            value = "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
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

    // Conflitos de unicidade esperados na geração são tratados de forma atômica no banco
    // (INSERT ... ON CONFLICT DO NOTHING), evitando abortar a transação PostgreSQL.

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
