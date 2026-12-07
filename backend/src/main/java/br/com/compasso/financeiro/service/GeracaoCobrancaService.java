package br.com.compasso.financeiro.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Serviço público de geração/manutenção de cobranças para outros módulos.
 */
public interface GeracaoCobrancaService {

    /** Gera cobranças mensais para todos os planos mensais ativos (idempotente). */
    void gerarCobrancasMensais();

    /** Gera cobrança por aula para o plano POR_AULA informado (V8: plano específico). */
    void gerarCobrancaPorAula(UUID professorId, UUID alunoId, UUID planoId, UUID aulaId, LocalDate dataAula);

    /** Calcula cobranças previstas para as datas informadas, sem persistir (V8: plano específico). */
    List<PrevisaoCobrancaAula> preverCobrancasPorAula(UUID professorId, UUID alunoId, UUID planoId, List<LocalDate> datasAula);

    /** Consulta a cobrança ativa (pendente ou paga) vinculada à aula, sem mutação. */
    Optional<CobrancaAulaResumo> consultarCobrancaDaAula(UUID professorId, UUID aulaId);

    /**
     * Bloqueia o plano relacionado à aula para serializar operações Agenda/Financeiro.
     */
    void bloquearPlanoRelacionadoAAula(UUID professorId, UUID alunoId, UUID aulaId);

    /** Bloqueia o plano informado (V8), quando existir, antes da criação de aulas. */
    void bloquearPlanoDoAluno(UUID professorId, UUID alunoId, UUID planoId);

    /** Ajusta a cobrança pendente vinculada à aula para a nova data local. */
    void ajustarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId, LocalDate novaDataAula);

    /** Cancela a cobrança pendente vinculada à aula. */
    void cancelarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId);
}
