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

/**
 * Serviço público mínimo de modalidades para os módulos que precisam validar a
 * propriedade do recurso. Não implementa edição/publicação da página pública.
 */
@Service
public class ModalidadeAulaService {

    private final ModalidadeAulaRepository modalidadeRepository;

    public ModalidadeAulaService(ModalidadeAulaRepository modalidadeRepository) {
        this.modalidadeRepository = modalidadeRepository;
    }

    @Transactional(readOnly = true)
    public boolean pertenceAoProfessor(UUID modalidadeId, UUID professorId) {
        return modalidadeRepository.existsByIdAndProfessorId(modalidadeId, professorId);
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
