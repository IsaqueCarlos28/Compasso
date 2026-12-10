package br.com.compasso.pagina_publica.service;

import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.entity.ModalidadeAula;
import br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;

/**
 * Serviço público mínimo de modalidades para os módulos que precisam validar a
 * propriedade e a disponibilidade do recurso. Não implementa edição/publicação
 * da página pública.
 */
@Service
public class ModalidadeAulaService {

    private final ModalidadeAulaRepository modalidadeRepository;

    public ModalidadeAulaService(ModalidadeAulaRepository modalidadeRepository) {
        this.modalidadeRepository = modalidadeRepository;
    }

    /**
     * Valida que a modalidade pertence ao professor e está ativa. Uma modalidade
     * de outro professor é tratada como inexistente (404), sem revelar dados de
     * terceiros; uma modalidade inativa é um conflito de estado (409).
     */
    @Transactional(readOnly = true)
    public void exigirAtivaDoProfessor(UUID modalidadeId, UUID professorId) {
        exigirAtiva(modalidadeRepository.findByIdAndProfessorId(modalidadeId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Modalidade não encontrada.")));
    }

    /**
     * Variante para fluxos de escrita: bloqueia a linha da modalidade até o fim
     * da transação, serializando a validação com a desativação concorrente.
     */
    @Transactional
    public void exigirAtivaDoProfessorParaEscrita(UUID modalidadeId, UUID professorId) {
        exigirAtiva(modalidadeRepository.findByIdAndProfessorIdForUpdate(modalidadeId, professorId)
                .orElseThrow(() -> Exceptions.naoEncontrado("Modalidade não encontrada.")));
    }

    private void exigirAtiva(ModalidadeAula modalidade) {
        if (!modalidade.isAtiva()) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT,
                    "A modalidade informada está inativa e não pode ser usada em novos registros.");
        }
    }

    /**
     * Resolve nomes de modalidades em lote com uma única consulta, para evitar
     * N+1 ao montar respostas paginadas. Modalidades inexistentes ficam fora do
     * mapa; o chamador decide o fallback de exibição.
     */
    @Transactional(readOnly = true)
    public Map<UUID, String> nomesPorIds(Collection<UUID> ids) {
        if (ids == null || ids.isEmpty()) {
            return Map.of();
        }
        Set<UUID> distintos = new LinkedHashSet<>(ids);
        distintos.remove(null);
        if (distintos.isEmpty()) {
            return Map.of();
        }
        Map<UUID, String> nomes = new HashMap<>();
        for (ModalidadeAula modalidade : modalidadeRepository.findAllById(distintos)) {
            nomes.put(modalidade.getId(), modalidade.getNome());
        }
        return nomes;
    }
}
