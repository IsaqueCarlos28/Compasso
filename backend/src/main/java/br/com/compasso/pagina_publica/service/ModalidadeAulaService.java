package br.com.compasso.pagina_publica.service;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
}
