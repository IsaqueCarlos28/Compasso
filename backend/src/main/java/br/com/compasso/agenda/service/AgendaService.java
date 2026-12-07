package br.com.compasso.agenda.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.agenda.dto.AulaCreateRequest;
import br.com.compasso.agenda.dto.AulaCreationPreviewResponse;
import br.com.compasso.agenda.dto.AulaCreationResult;
import br.com.compasso.agenda.dto.AulaPatchRequest;
import br.com.compasso.agenda.dto.AulaResponse;
import br.com.compasso.agenda.dto.AulaStatusPatchRequest;
import br.com.compasso.agenda.dto.CancelamentoPreviaResponse;
import br.com.compasso.agenda.dto.RemarcacaoRequest;
import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.agenda.entity.StatusAula;
import br.com.compasso.agenda.repository.AulaRepository;
import br.com.compasso.aluno.entity.Aluno;
import br.com.compasso.aluno.service.AlunoService;
import br.com.compasso.financeiro.service.CobrancaAulaResumo;
import br.com.compasso.financeiro.service.GeracaoCobrancaService;
import br.com.compasso.financeiro.service.PrevisaoCobrancaAula;
import br.com.compasso.pagina_publica.service.ModalidadeAulaService;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.usuario.service.UsuarioService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.Predicate;

/**
 * Regras do módulo Agenda. O professor é sempre resolvido pela sessão; aluno,
 * modalidade e aula de outro professor são tratados como inexistentes (404).
 *
 * <p>Operações que afetam cobranças delegam ao serviço público do Financeiro e
 * participam da mesma transação. A ordem de bloqueios é plano → aula →
 * cobrança, conforme as regras de integridade do banco.</p>
 */
@Service
public class AgendaService {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

    /**
     * Limite técnico de segurança para uma única requisição de recorrência.
     * Não é regra de produto: evita materializar um número ilimitado de aulas em
     * uma transação. Registrado na SPEC do módulo.
     */
    private static final int LIMITE_TECNICO_OCORRENCIAS = 520;

    private final AulaRepository aulaRepository;
    private final ProfessorService professorService;
    private final AlunoService alunoService;
    private final ModalidadeAulaService modalidadeAulaService;
    private final AulaResponseMapper aulaResponseMapper;
    private final GeracaoCobrancaService geracaoCobrancaService;
    private final UsuarioService usuarioService;
    private final Clock clock;
    private final EntityManager entityManager;

    public AgendaService(AulaRepository aulaRepository,
            ProfessorService professorService,
            AlunoService alunoService,
            ModalidadeAulaService modalidadeAulaService,
            AulaResponseMapper aulaResponseMapper,
            GeracaoCobrancaService geracaoCobrancaService,
            UsuarioService usuarioService,
            Clock clock,
            EntityManager entityManager) {
        this.aulaRepository = aulaRepository;
        this.professorService = professorService;
        this.alunoService = alunoService;
        this.modalidadeAulaService = modalidadeAulaService;
        this.aulaResponseMapper = aulaResponseMapper;
        this.geracaoCobrancaService = geracaoCobrancaService;
        this.usuarioService = usuarioService;
        this.clock = clock;
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public Page<Aula> listar(UUID usuarioId,
            OffsetDateTime inicio,
            OffsetDateTime fim,
            UUID alunoId,
            StatusAula status,
            Pageable pageable) {

        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        validarIntervalo(inicio, fim);
        return aulaRepository.findAll(filtro(professor.getId(), inicio.toInstant(), fim.toInstant(), alunoId, status),
                pageable);
    }

    @Transactional(readOnly = true)
    public boolean existeAula(UUID usuarioId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        return aulaRepository.existsByProfessorId(professor.getId());
    }

    @Transactional(readOnly = true)
    public AulaCreationPreviewResponse previa(UUID usuarioId, AulaCreateRequest requisicao) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obter(usuarioId, requisicao.alunoId());
        if (requisicao.planoId() == null) {
            throw Exceptions.requisicaoInvalida("A contratação (planoId) é obrigatória.",
                    List.of(new ValidationError("planoId", "REQUIRED", "A contratação (planoId) deve ser informada.")));
        }
        br.com.compasso.financeiro.entity.PlanoPagamento plano = entityManager.find(
                br.com.compasso.financeiro.entity.PlanoPagamento.class, requisicao.planoId());
        if (plano == null || !plano.getProfessorId().equals(professor.getId()) || !plano.getAlunoId().equals(aluno.getId())) {
            throw Exceptions.naoEncontrado("Plano não encontrado.");
        }
        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A contratação informada está encerrada.");
        }
        validarModalidade(professor.getId(), plano.getModalidadeId());

        List<Ocorrencia> ocorrencias = ocorrencias(requisicao);
        validarSemSobreposicao(professor.getId(), null, ocorrencias);
        List<LocalDate> datas = ocorrencias.stream().map(ocorrencia -> dataLocal(ocorrencia.inicio())).toList();
        List<PrevisaoCobrancaAula> previsoes = geracaoCobrancaService.preverCobrancasPorAula(
                professor.getId(), aluno.getId(), plano.getId(), datas);

        List<AulaCreationPreviewResponse.CobrancaPrevista> cobrancas = new ArrayList<>();
        for (int indice = 0; indice < ocorrencias.size() && indice < previsoes.size(); indice++) {
            PrevisaoCobrancaAula previsao = previsoes.get(indice);
            cobrancas.add(new AulaCreationPreviewResponse.CobrancaPrevista(
                    ocorrencias.get(indice).inicio(), previsao.valor(), previsao.vencimentoEm()));
        }

        return new AulaCreationPreviewResponse(ocorrencias.size(), cobrancas.size(), cobrancas);
    }

    /**
     * Cria a aula ou a série semanal. Os dados financeiros são recalculados
     * depois do bloqueio do plano; o resultado de uma prévia anterior não é
     * reutilizado como fonte de verdade.
     */
    @Transactional
    public AulaCreationResult criar(UUID usuarioId, AulaCreateRequest requisicao) {
        // Ordem de bloqueios: conta -> aluno -> plano -> aula -> cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aluno aluno = alunoService.obterParaAtualizacao(usuarioId, requisicao.alunoId());
        if (!aluno.isAtivo()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "Aluno inativo não pode receber novas aulas.");
        }
        if (requisicao.planoId() == null) {
            throw Exceptions.requisicaoInvalida("A contratação (planoId) é obrigatória.",
                    List.of(new ValidationError("planoId", "REQUIRED", "A contratação (planoId) deve ser informada.")));
        }
        br.com.compasso.financeiro.entity.PlanoPagamento plano = entityManager.find(
                br.com.compasso.financeiro.entity.PlanoPagamento.class, requisicao.planoId());
        if (plano == null || !plano.getProfessorId().equals(professor.getId()) || !plano.getAlunoId().equals(aluno.getId())) {
            throw Exceptions.naoEncontrado("Plano não encontrado.");
        }
        if (plano.getEncerradoEm() != null) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "A contratação informada está encerrada.");
        }
        UUID modalidadeId = plano.getModalidadeId();
        validarModalidade(professor.getId(), modalidadeId);

        List<Ocorrencia> ocorrencias = ocorrencias(requisicao);
        bloquearProfessor(professor.getId());
        validarSemSobreposicao(professor.getId(), null, ocorrencias);
        List<LocalDate> datas = ocorrencias.stream().map(ocorrencia -> dataLocal(ocorrencia.inicio())).toList();

        geracaoCobrancaService.bloquearPlanoDoAluno(professor.getId(), aluno.getId(), plano.getId());

        // Recalcula as cobranças previstas com o plano bloqueado.
        List<PrevisaoCobrancaAula> previsoes = geracaoCobrancaService.preverCobrancasPorAula(
                professor.getId(), aluno.getId(), plano.getId(), datas);

        List<Aula> aulas = new ArrayList<>();
        for (Ocorrencia ocorrencia : ocorrencias) {
            aulas.add(new Aula(
                    professor.getId(),
                    aluno.getId(),
                    modalidadeId,
                    plano.getId(),
                    ocorrencia.inicio().toInstant(),
                    ocorrencia.fim().toInstant(),
                    opcional(requisicao.observacoes())));
        }

        aulaRepository.saveAll(aulas);
        aulaRepository.flush();

        for (Aula aula : aulas) {
            geracaoCobrancaService.gerarCobrancaPorAula(
                    professor.getId(), aluno.getId(), plano.getId(), aula.getId(), dataLocal(aula.getInicioEm()));
        }

        List<AulaResponse> respostas = aulaResponseMapper.toResponses(aulas);
        return new AulaCreationResult(respostas, respostas.size(), previsoes.size());
    }

    public Aula obter(UUID usuarioId, UUID aulaId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        return buscarDoProfessor(professor.getId(), aulaId);
    }

    @Transactional
    public Aula editar(UUID usuarioId, UUID aulaId, AulaPatchRequest patch) {
        // Ordem de bloqueios: conta → aluno → plano → aula → cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aula atual = buscarDoProfessor(professor.getId(), aulaId);
        recusarCancelada(atual);

        if (patch.possui("modalidadeId")) {
            throw campoInvalido("modalidadeId",
                    "A modalidade é derivada da contratação e não pode ser alterada.");
        }

        boolean alteraHorario = patch.possui("inicioEm") || patch.possui("fimEm");

        if (alteraHorario) {
            // Ordem de bloqueios: aluno → plano → aula → cobrança.
            alunoService.obterParaAtualizacaoDoProfessor(professor.getId(), atual.getAlunoId());
            geracaoCobrancaService.bloquearPlanoRelacionadoAAula(
                    professor.getId(), atual.getAlunoId(), aulaId);
        }

        Aula aula = buscarParaAtualizacao(professor.getId(), aulaId);
        recusarCancelada(aula);

        // O estado final é calculado sobre a linha bloqueada, evitando sobrescrever
        // alterações concorrentes com valores lidos antes do lock. A modalidade é
        // imutável: sempre deriva da contratação já vinculada à aula.
        UUID modalidadeFinal = aula.getModalidadeId();
        OffsetDateTime inicioFinal = patch.possui("inicioEm")
                ? exigirData(patch.getInicioEm(), "inicioEm")
                : aula.getInicioEm().atZone(ZONA_CALENDARIO).toOffsetDateTime();
        OffsetDateTime fimFinal = patch.possui("fimEm")
                ? exigirData(patch.getFimEm(), "fimEm")
                : aula.getFimEm().atZone(ZONA_CALENDARIO).toOffsetDateTime();
        validarPeriodo(inicioFinal, fimFinal);
        if (alteraHorario) {
            bloquearProfessor(professor.getId());
            validarSemSobreposicao(professor.getId(), aulaId, inicioFinal.toInstant(), fimFinal.toInstant());
        }

        String observacoesFinal = patch.possui("observacoes")
                ? opcional(patch.getObservacoes())
                : aula.getObservacoes();

        LocalDate dataAnterior = dataLocal(aula.getInicioEm());
        aula.atualizarDados(modalidadeFinal, inicioFinal.toInstant(), fimFinal.toInstant(), observacoesFinal);

        if (alteraHorario) {
            aulaRepository.saveAndFlush(aula);
            LocalDate novaData = dataLocal(aula.getInicioEm());
            if (!novaData.equals(dataAnterior)) {
                geracaoCobrancaService.ajustarCobrancaPendentePorAula(
                        professor.getId(), aula.getAlunoId(), aulaId, novaData);
            }
        } else {
            aulaRepository.save(aula);
        }

        return aula;
    }

    @Transactional
    public Aula remarcar(UUID usuarioId, UUID aulaId, RemarcacaoRequest requisicao) {
        // Ordem de bloqueios: conta -> aluno -> plano -> aula -> cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        // Consulta apenas o aluno: não carregue Aula antes dos locks, pois outra
        // transação pode alterar/cancelar a linha enquanto esta aguarda o plano.
        UUID alunoId = buscarAlunoIdDoProfessor(professor.getId(), aulaId);
        validarPeriodo(requisicao.inicioEm(), requisicao.fimEm());
        bloquearProfessor(professor.getId());
        validarSemSobreposicao(professor.getId(), aulaId, requisicao.inicioEm().toInstant(), requisicao.fimEm().toInstant());
        alunoService.obterParaAtualizacaoDoProfessor(professor.getId(), alunoId);
        geracaoCobrancaService.bloquearPlanoRelacionadoAAula(professor.getId(), alunoId, aulaId);

        Aula aula = buscarParaAtualizacao(professor.getId(), aulaId);
        recusarCancelada(aula);

        LocalDate dataAnterior = dataLocal(aula.getInicioEm());
        aula.remarcar(requisicao.inicioEm().toInstant(), requisicao.fimEm().toInstant());
        aulaRepository.saveAndFlush(aula);

        LocalDate novaData = dataLocal(aula.getInicioEm());
        if (!novaData.equals(dataAnterior)) {
            geracaoCobrancaService.ajustarCobrancaPendentePorAula(
                    professor.getId(), aula.getAlunoId(), aulaId, novaData);
        }

        return aula;
    }

    @Transactional(readOnly = true)
    public CancelamentoPreviaResponse previaCancelamento(UUID usuarioId, UUID aulaId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        Aula aula = buscarDoProfessor(professor.getId(), aulaId);

        Optional<CobrancaAulaResumo> resumo = geracaoCobrancaService.consultarCobrancaDaAula(
                professor.getId(), aulaId);
        CancelamentoPreviaResponse.CobrancaPrevia cobranca = resumo
                .map(item -> new CancelamentoPreviaResponse.CobrancaPrevia(
                        item.status(), item.valor(), item.vencimentoEm()))
                .orElse(null);

        return new CancelamentoPreviaResponse(aula.getId(), aula.getStatus(), cobranca);
    }

    @Transactional
    public void cancelar(UUID usuarioId, UUID aulaId) {
        // Ordem de bloqueios: conta → aluno → plano → aula → cobrança.
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        // Consulta apenas o aluno: não carregue Aula antes dos locks, pois outra
        // transação pode alterar/cancelar a linha enquanto esta aguarda o plano.
        UUID alunoId = buscarAlunoIdDoProfessor(professor.getId(), aulaId);
        alunoService.obterParaAtualizacaoDoProfessor(professor.getId(), alunoId);
        geracaoCobrancaService.bloquearPlanoRelacionadoAAula(professor.getId(), alunoId, aulaId);

        // Revalida o estado sobre a versão atual da linha, já bloqueada.
        Aula aula = buscarParaAtualizacao(professor.getId(), aulaId);
        recusarCancelada(aula);

        aula.cancelar();
        aulaRepository.saveAndFlush(aula);
        geracaoCobrancaService.cancelarCobrancaPendentePorAula(
                professor.getId(), aula.getAlunoId(), aulaId);
    }

    @Transactional
    public Aula registrarStatus(UUID usuarioId, UUID aulaId, AulaStatusPatchRequest requisicao) {
        // Ordem de bloqueios: conta → aluno → aula (sem plano/cobrança neste fluxo).
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        UUID alunoId = buscarAlunoIdDoProfessor(professor.getId(), aulaId);
        alunoService.obterParaAtualizacaoDoProfessor(professor.getId(), alunoId);

        Aula aula = buscarParaAtualizacao(professor.getId(), aulaId);
        recusarCancelada(aula);

        StatusAula novoStatus = requisicao.status();
        if (novoStatus != StatusAula.AGENDADA && novoStatus != StatusAula.DADA && novoStatus != StatusAula.FALTA) {
            throw campoInvalido("status",
                    "O status deve ser AGENDADA, DADA ou FALTA; o cancelamento usa a operação específica.");
        }

        if ((novoStatus == StatusAula.DADA || novoStatus == StatusAula.FALTA)
                && clock.instant().isBefore(aula.getInicioEm())) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "Dada/falta só pode ser registrada a partir do horário de início da aula.");
        }

        if (aula.getStatus() != novoStatus) {
            aula.registrarStatus(novoStatus);
            aulaRepository.save(aula);
        }

        return aula;
    }

    @Transactional(readOnly = true)
    public Page<Aula> listarHistoricoAluno(UUID usuarioId, UUID alunoId, Pageable pageable) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        alunoService.obter(usuarioId, alunoId);
        return aulaRepository.findAll(
                (raiz, consulta, criterio) -> criterio.and(
                        criterio.equal(raiz.get("professorId"), professor.getId()),
                        criterio.equal(raiz.get("alunoId"), alunoId)),
                pageable);
    }

    /** Prévia: lista aulas futuras agendadas que seriam canceladas na inativação. */
    @Transactional(readOnly = true)
    public List<Aula> listarFuturasAgendadasParaInativacao(UUID professorId, UUID alunoId) {
        return aulaRepository.findFuturasAgendadasByAluno(professorId, alunoId, clock.instant());
    }

    /**
     * Cancela aulas futuras agendadas do aluno durante a inativação. O chamador
     * deve garantir a ordem de locks aluno → plano → aula → cobrança e executar
     * na mesma transação da inativação.
     */
    @Transactional
    public List<UUID> cancelarAulasFuturasAgendadasParaInativacao(UUID professorId, UUID alunoId) {
        List<Aula> aulas = aulaRepository.findFuturasAgendadasByAlunoForUpdate(professorId, alunoId, clock.instant());
        List<UUID> ids = new ArrayList<>();
        for (Aula aula : aulas) {
            if (!aula.isCancelada()) {
                aula.cancelar();
                ids.add(aula.getId());
            }
        }
        if (!aulas.isEmpty()) {
            aulaRepository.saveAll(aulas);
            aulaRepository.flush();
        }
        return ids;
    }

    @Transactional(readOnly = true)
    public long contarAulasDoAluno(UUID professorId, UUID alunoId) {
        return aulaRepository.countByProfessorIdAndAlunoId(professorId, alunoId);
    }

    /**
     * Bloqueia todas as aulas do aluno (qualquer estado) e limpa observações
     * textuais para a anonimização (RF40). O chamador deve garantir a ordem de
     * locks aluno → plano → aula → cobrança na mesma transação.
     */
    @Transactional
    public void limparObservacoesParaAnonimizacao(UUID professorId, UUID alunoId) {
        List<Aula> aulas = aulaRepository.findByProfessorIdAndAlunoIdForUpdate(professorId, alunoId);
        for (Aula aula : aulas) {
            aula.limparObservacoes();
        }
        if (!aulas.isEmpty()) {
            aulaRepository.saveAll(aulas);
        }
    }

    private void bloquearProfessor(UUID professorId) {
        entityManager.find(Professor.class, professorId, LockModeType.PESSIMISTIC_WRITE);
    }

    private void validarSemSobreposicao(UUID professorId, UUID excluirAulaId, Instant inicio, Instant fim) {
        boolean sobrepoe = aulaRepository.existeSobreposicao(professorId, excluirAulaId, inicio, fim);
        if (sobrepoe) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "O hor\u00e1rio informado sobrep\u00f5e outra aula n\u00e3o cancelada do professor.");
        }
    }

    private void validarSemSobreposicao(UUID professorId, UUID excluirAulaId, List<Ocorrencia> ocorrencias) {
        for (int i = 0; i < ocorrencias.size(); i++) {
            Ocorrencia atual = ocorrencias.get(i);
            Instant inicio = atual.inicio().toInstant();
            Instant fim = atual.fim().toInstant();
            validarSemSobreposicao(professorId, excluirAulaId, inicio, fim);
            for (int j = i + 1; j < ocorrencias.size(); j++) {
                Ocorrencia outra = ocorrencias.get(j);
                if (inicio.isBefore(outra.fim().toInstant()) && fim.isAfter(outra.inicio().toInstant())) {
                    throw Exceptions.conflito(ErrorCodes.CONFLICT,
                            "A s\u00e9rie informada cont\u00e9m ocorr\u00eancias com hor\u00e1rios sobrepostos.");
                }
            }
        }
    }

    private Specification<Aula> filtro(UUID professorId,
            Instant inicio,
            Instant fim,
            UUID alunoId,
            StatusAula status) {

        return (raiz, consulta, criterio) -> {
            List<Predicate> predicados = new ArrayList<>();
            predicados.add(criterio.equal(raiz.get("professorId"), professorId));
            predicados.add(criterio.greaterThanOrEqualTo(raiz.get("inicioEm"), inicio));
            predicados.add(criterio.lessThan(raiz.get("inicioEm"), fim));
            if (alunoId != null) {
                predicados.add(criterio.equal(raiz.get("alunoId"), alunoId));
            }
            if (status != null) {
                predicados.add(criterio.equal(raiz.get("status"), status));
            }
            return criterio.and(predicados.toArray(new Predicate[0]));
        };
    }

    private List<Ocorrencia> ocorrencias(AulaCreateRequest requisicao) {
        validarPeriodo(requisicao.inicioEm(), requisicao.fimEm());

        if (requisicao.repetirSemanalmente() == null) {
            return List.of(new Ocorrencia(requisicao.inicioEm(), requisicao.fimEm()));
        }

        ZonedDateTime primeira = requisicao.inicioEm().atZoneSameInstant(ZONA_CALENDARIO);
        Duration duracao = Duration.between(requisicao.inicioEm(), requisicao.fimEm());
        LocalDate ate = requisicao.repetirSemanalmente().ate();

        if (ate.isBefore(primeira.toLocalDate())) {
            throw campoInvalido("repetirSemanalmente.ate",
                    "A data final da repetição não pode ser anterior ao início da primeira aula.");
        }

        List<Ocorrencia> ocorrencias = new ArrayList<>();
        for (int semana = 0;; semana++) {
            ZonedDateTime inicio = primeira.plusWeeks(semana);
            if (inicio.toLocalDate().isAfter(ate)) {
                break;
            }
            if (ocorrencias.size() >= LIMITE_TECNICO_OCORRENCIAS) {
                throw campoInvalido("repetirSemanalmente.ate",
                        "A repetição excede o limite técnico de " + LIMITE_TECNICO_OCORRENCIAS + " aulas por comando.");
            }
            OffsetDateTime inicioOffset = inicio.toOffsetDateTime();
            ocorrencias.add(new Ocorrencia(inicioOffset, inicioOffset.plus(duracao)));
        }
        return ocorrencias;
    }

    private void validarIntervalo(OffsetDateTime inicio, OffsetDateTime fim) {
        if (inicio == null || fim == null) {
            throw campoInvalido("inicio", "Os parâmetros inicio e fim são obrigatórios.");
        }
        if (!inicio.isBefore(fim)) {
            throw campoInvalido("fim", "O fim do intervalo deve ser posterior ao início.");
        }
    }

    private void validarPeriodo(OffsetDateTime inicio, OffsetDateTime fim) {
        if (inicio == null) {
            throw campoInvalido("inicioEm", "O início da aula é obrigatório.");
        }
        if (fim == null) {
            throw campoInvalido("fimEm", "O término da aula é obrigatório.");
        }
        if (!inicio.isBefore(fim)) {
            throw campoInvalido("fimEm", "O término da aula deve ser posterior ao início.");
        }
    }

    private OffsetDateTime exigirData(OffsetDateTime valor, String campo) {
        if (valor == null) {
            throw campoInvalido(campo, "O campo " + campo + " não pode ser nulo.");
        }
        return valor;
    }

    private void validarModalidade(UUID professorId, UUID modalidadeId) {
        if (modalidadeId == null || !modalidadeAulaService.pertenceAoProfessor(modalidadeId, professorId)) {
            throw Exceptions.naoEncontrado("Modalidade não encontrada. modalidadeId=" + modalidadeId + " professorId=" + professorId);
        }
    }

    private void recusarCancelada(Aula aula) {
        if (aula.isCancelada()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "Uma aula cancelada não pode ser editada, remarcada, cancelada novamente ou ter o status alterado.");
        }
    }

    private UUID buscarAlunoIdDoProfessor(UUID professorId, UUID aulaId) {
        return aulaRepository.findAlunoIdByIdAndProfessorId(aulaId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Aula não encontrada."));
    }

    private Aula buscarDoProfessor(UUID professorId, UUID aulaId) {
        return aulaRepository.findByIdAndProfessorId(aulaId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Aula não encontrada."));
    }

    private Aula buscarParaAtualizacao(UUID professorId, UUID aulaId) {
        Aula aula = aulaRepository.findByIdAndProfessorIdForUpdate(aulaId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Aula não encontrada."));
        entityManager.refresh(aula, LockModeType.PESSIMISTIC_WRITE);
        return aula;
    }

    private LocalDate dataLocal(Instant inicioEm) {
        return inicioEm.atZone(ZONA_CALENDARIO).toLocalDate();
    }

    private LocalDate dataLocal(OffsetDateTime inicioEm) {
        return inicioEm.atZoneSameInstant(ZONA_CALENDARIO).toLocalDate();
    }

    private String opcional(String valor) {
        if (valor == null) {
            return null;
        }
        String normalizado = valor.trim();
        return normalizado.isEmpty() ? null : normalizado;
    }

    private br.com.compasso.shared.error.ApiException campoInvalido(String campo, String mensagem) {
        return Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.",
                List.of(new ValidationError(campo, "INVALID_VALUE", mensagem)));
    }

    private record Ocorrencia(OffsetDateTime inicio, OffsetDateTime fim) {
    }
}
