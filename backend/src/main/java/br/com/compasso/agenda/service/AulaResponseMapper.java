package br.com.compasso.agenda.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import br.com.compasso.agenda.dto.AulaResponse;
import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.pagina_publica.service.ModalidadeAulaService;
import br.com.compasso.shared.web.PageResponse;

/**
 * Monta {@link AulaResponse} resolvendo o nome da modalidade da contratação.
 *
 * <p>Consultas em lote resolvem todos os nomes da página com uma única consulta,
 * evitando N+1. O fallback "Modalidade" espelha o comportamento já adotado pelo
 * Financeiro para cobranças sem modalidade resolvível; com a FK composta do V8
 * a modalidade sempre existe, então o fallback é apenas defensivo.</p>
 */
@Component
public class AulaResponseMapper {

    static final String MODALIDADE_PADRAO = "Modalidade";

    private final ModalidadeAulaService modalidadeAulaService;

    public AulaResponseMapper(ModalidadeAulaService modalidadeAulaService) {
        this.modalidadeAulaService = modalidadeAulaService;
    }

    public AulaResponse toResponse(Aula aula) {
        Map<UUID, String> nomes = modalidadeAulaService.nomesPorIds(List.of(aula.getModalidadeId()));
        return AulaResponse.de(aula, nomeDe(aula, nomes));
    }

    public List<AulaResponse> toResponses(List<Aula> aulas) {
        Map<UUID, String> nomes = nomesDe(aulas);
        return aulas.stream().map(aula -> AulaResponse.de(aula, nomeDe(aula, nomes))).toList();
    }

    public PageResponse<AulaResponse> toPage(Page<Aula> pagina) {
        Map<UUID, String> nomes = nomesDe(pagina.getContent());
        return PageResponse.de(pagina, aula -> AulaResponse.de(aula, nomeDe(aula, nomes)));
    }

    private Map<UUID, String> nomesDe(List<Aula> aulas) {
        return modalidadeAulaService.nomesPorIds(
                aulas.stream().map(Aula::getModalidadeId).toList());
    }

    private String nomeDe(Aula aula, Map<UUID, String> nomes) {
        return nomes.getOrDefault(aula.getModalidadeId(), MODALIDADE_PADRAO);
    }
}
