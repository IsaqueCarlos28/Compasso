package br.com.compasso.financeiro.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Servi?o p?blico de gera??o/manuten??o de cobran?as para outros m?dulos.
 */
public interface GeracaoCobrancaService {

    /** Gera cobran?as mensais para todos os planos mensais ativos (idempotente). */
    void gerarCobrancasMensais();

    /** Gera cobran?a por aula para o plano POR_AULA informado (V8: plano espec?fico). */
    void gerarCobrancaPorAula(UUID professorId, UUID alunoId, UUID planoId, UUID aulaId, LocalDate dataAula);

    /** Calcula cobran?as previstas para as datas informadas, sem persistir (V8: plano espec?fico). */
    List<PrevisaoCobrancaAula> preverCobrancasPorAula(UUID professorId, UUID alunoId, UUID planoId, List<LocalDate> datasAula);

    /** Consulta a cobran?a ativa (pendente ou paga) vinculada ? aula, sem muta??o. */
    Optional<CobrancaAulaResumo> consultarCobrancaDaAula(UUID professorId, UUID aulaId);

    /**
     * Bloqueia o plano relacionado ? aula para serializar opera??es Agenda/Financeiro.
     */
    void bloquearPlanoRelacionadoAAula(UUID professorId, UUID alunoId, UUID aulaId);

    /** Bloqueia o plano informado (V8), quando existir, antes da cria??o de aulas. */
    void bloquearPlanoDoAluno(UUID professorId, UUID alunoId, UUID planoId);

    /** Ajusta a cobran?a pendente vinculada ? aula para a nova data local. */
    void ajustarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId, LocalDate novaDataAula);

    /** Cancela a cobran?a pendente vinculada ? aula. */
    void cancelarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId);
}
