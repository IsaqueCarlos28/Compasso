package br.com.compasso.financeiro.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Serviço público de geração e manutenção de cobranças, disponibilizado para
 * outros módulos (ex.: Agenda) sem expor repositórios ou entidades internas do
 * Financeiro.
 */
public interface GeracaoCobrancaService {

    /**
     * Gera cobranças mensais para todos os planos mensais ativos.
     * Idempotente: executar mais de uma vez não duplica cobranças.
     * Recupera períodos não processados após indisponibilidade.
     */
    void gerarCobrancasMensais();

    /**
     * Gera uma cobrança por aula para um plano com periodicidade POR_AULA.
     *
     * @param professorId identificador do professor
     * @param alunoId     identificador do aluno
     * @param aulaId      identificador da aula
     * @param dataAula    data local da aula em America/Sao_Paulo
     */
    void gerarCobrancaPorAula(UUID professorId, UUID alunoId, UUID aulaId, LocalDate dataAula);

    /**
     * Calcula as cobranças previstas para as datas locais informadas, sem
     * persistir. Retorna lista vazia quando o aluno não possui plano ativo por
     * aula.
     */
    List<PrevisaoCobrancaAula> preverCobrancasPorAula(UUID professorId, UUID alunoId, List<LocalDate> datasAula);

    /** Consulta a cobrança ativa (pendente ou paga) vinculada à aula, sem mutação. */
    Optional<CobrancaAulaResumo> consultarCobrancaDaAula(UUID professorId, UUID aulaId);

    /**
     * Bloqueia o plano relacionado à aula para serializar operações Agenda/Financeiro.
     * Usa o plano da cobrança pendente quando existir; caso contrário, bloqueia o plano
     * ativo do aluno. Não bloqueia aula nem cobrança: o chamador deve adquirir os locks
     * restantes na ordem acordada (conta → aluno → plano → aula → cobrança).
     * Não falha quando não há plano.
     */
    void bloquearPlanoRelacionadoAAula(UUID professorId, UUID alunoId, UUID aulaId);

    /** Bloqueia o plano ativo do aluno, quando existir, antes da criação de aulas. */
    void bloquearPlanoAtivoDoAluno(UUID professorId, UUID alunoId);

    /**
     * Ajusta a cobrança pendente vinculada à aula para a nova data local,
     * preservando cobranças pagas e canceladas. Deve participar da mesma
     * transação da remarcação da aula.
     */
    void ajustarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId, LocalDate novaDataAula);

    /**
     * Cancela a cobrança pendente vinculada à aula, preservando cobranças pagas
     * e canceladas. Deve participar da mesma transação do cancelamento da aula.
     */
    void cancelarCobrancaPendentePorAula(UUID professorId, UUID alunoId, UUID aulaId);
}
