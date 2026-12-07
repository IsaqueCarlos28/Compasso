package br.com.compasso.agenda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import br.com.compasso.agenda.dto.AulaResponse;
import br.com.compasso.agenda.entity.Aula;
import br.com.compasso.pagina_publica.service.ModalidadeAulaService;
import br.com.compasso.shared.web.PageResponse;

/**
 * Garante que a montagem de {@link AulaResponse} resolve nomes em lote (sem
 * N+1) e mantém o fallback defensivo quando a modalidade não é encontrada.
 */
class AulaResponseMapperTest {

    private final ModalidadeAulaService modalidadeAulaService = mock(ModalidadeAulaService.class);
    private final AulaResponseMapper mapper = new AulaResponseMapper(modalidadeAulaService);

    private Aula aula(UUID modalidadeId) {
        return new Aula(
                UUID.randomUUID(),
                UUID.randomUUID(),
                modalidadeId,
                UUID.randomUUID(),
                Instant.parse("2026-02-10T13:00:00Z"),
                Instant.parse("2026-02-10T14:00:00Z"),
                "Observação");
    }

    @Test
    void resolveNomesEmLoteUmaUnicaVezPorPagina() {
        Aula primeira = aula(UUID.randomUUID());
        Aula segunda = aula(primeira.getModalidadeId());
        Aula terceira = aula(UUID.randomUUID());
        when(modalidadeAulaService.nomesPorIds(any())).thenReturn(Map.of(
                primeira.getModalidadeId(), "Violão",
                terceira.getModalidadeId(), "Piano"));

        Page<Aula> pagina = new PageImpl<>(List.of(primeira, segunda, terceira),
                PageRequest.of(0, 20), 3);
        PageResponse<AulaResponse> resposta = mapper.toPage(pagina);

        assertThat(resposta.content())
                .extracting(AulaResponse::modalidadeNome)
                .containsExactly("Violão", "Violão", "Piano");
        assertThat(resposta.content())
                .extracting(AulaResponse::planoId)
                .containsExactly(primeira.getPlanoId(), segunda.getPlanoId(), terceira.getPlanoId());
        verify(modalidadeAulaService, times(1)).nomesPorIds(any());
        verifyNoMoreInteractions(modalidadeAulaService);
    }

    @Test
    void usaFallbackQuandoANomeNaoResolve() {
        Aula aula = aula(UUID.randomUUID());
        when(modalidadeAulaService.nomesPorIds(any())).thenReturn(Map.of());

        AulaResponse resposta = mapper.toResponse(aula);

        assertThat(resposta.modalidadeNome()).isEqualTo(AulaResponseMapper.MODALIDADE_PADRAO);
        assertThat(resposta.planoId()).isEqualTo(aula.getPlanoId());
        assertThat(resposta.modalidadeId()).isEqualTo(aula.getModalidadeId());
    }

    @Test
    void paginaVaziaNaoSolicitaNomes() {
        PageResponse<AulaResponse> resposta = mapper.toPage(new PageImpl<>(List.of()));

        assertThat(resposta.content()).isEmpty();
        verify(modalidadeAulaService).nomesPorIds(List.of());
        verifyNoMoreInteractions(modalidadeAulaService);
    }
}
