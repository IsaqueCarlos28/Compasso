package br.com.compasso.financeiro.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.dto.PlanoCreateRequest;
import br.com.compasso.financeiro.dto.PlanoPatchRequest;
import br.com.compasso.financeiro.dto.PlanoResponse;
import br.com.compasso.financeiro.entity.PeriodicidadePlano;
import br.com.compasso.financeiro.entity.PlanoPagamento;
import br.com.compasso.financeiro.repository.CobrancaRepository;
import br.com.compasso.financeiro.repository.PlanoPagamentoRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;

/**
 * Regras do módulo financeiro: planos de pagamento e impedimentos de edição
 * decorrentes da geração de cobranças. As operações resolvem o professor pela
 * sessão autenticada e tratam aluno de outro professor como inexistente.
 */
@Service
public class FinanceiroService {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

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

        validarConfiguracao(requisicao.periodicidade(), requisicao.valor(), requisicao.inicioEm(),
                requisicao.diaVencimento(), requisicao.prazoVencimentoDias());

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

    private void validarConfiguracao(PeriodicidadePlano periodicidade,
            BigDecimal valor,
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
