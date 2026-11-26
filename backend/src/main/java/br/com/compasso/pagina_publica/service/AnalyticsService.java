package br.com.compasso.pagina_publica.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.dto.IndicadoresAnalyticsResponse;
import br.com.compasso.pagina_publica.entity.EventoAnalytics;
import br.com.compasso.pagina_publica.entity.TipoEventoAnalytics;
import br.com.compasso.pagina_publica.repository.EventoAnalyticsRepository;

@Service
public class AnalyticsService {

    private static final int ESCALA_TAXA = 2;

    private final EventoAnalyticsRepository eventoAnalyticsRepository;
    private final PerfilPublicoService perfilPublicoService;

    public AnalyticsService(EventoAnalyticsRepository eventoAnalyticsRepository,
            PerfilPublicoService perfilPublicoService) {
        this.eventoAnalyticsRepository = eventoAnalyticsRepository;
        this.perfilPublicoService = perfilPublicoService;
    }

    @Transactional
    public void registrar(String slug, TipoEventoAnalytics tipo) {
        var perfil = perfilPublicoService.obterPublicadoPorSlug(slug);
        EventoAnalytics evento = new EventoAnalytics(perfil.getProfessorId(), perfil.getId(),
                tipo.valorPersistido());
        eventoAnalyticsRepository.save(evento);
    }

    @Transactional(readOnly = true)
    public IndicadoresAnalyticsResponse consultar(java.util.UUID professorId) {
        var totais = eventoAnalyticsRepository.somarTotaisPorProfessor(professorId);
        long totalVisitas = totais == null ? 0L : totais.getTotalVisitas();
        long totalCliques = totais == null ? 0L : totais.getTotalCliques();

        BigDecimal taxaConversao;
        if (totalVisitas == 0L) {
            taxaConversao = BigDecimal.ZERO.setScale(ESCALA_TAXA);
        } else {
            taxaConversao = BigDecimal.valueOf(totalCliques)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(totalVisitas), ESCALA_TAXA, RoundingMode.HALF_UP);
        }

        return new IndicadoresAnalyticsResponse(totalVisitas, totalCliques, taxaConversao);
    }

    @Transactional
    public void removerPorProfessorId(java.util.UUID professorId) {
        eventoAnalyticsRepository.deleteByProfessorId(professorId);
    }
}