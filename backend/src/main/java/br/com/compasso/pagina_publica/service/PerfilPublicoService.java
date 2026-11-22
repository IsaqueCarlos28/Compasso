package br.com.compasso.pagina_publica.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.dto.ModalidadePublicaResponse;
import br.com.compasso.pagina_publica.dto.PublicProfileResponse;
import br.com.compasso.pagina_publica.entity.PerfilPublico;
import br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository;
import br.com.compasso.pagina_publica.repository.PerfilPublicoRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;

/** Serviço público do perfil público. */
@Service
public class PerfilPublicoService {

    private static final Logger log = LoggerFactory.getLogger(PerfilPublicoService.class);
    private static final int LIMITE_SLUG = 120;
    private static final int TAMANHO_SUFIXO_UUID = 12;
    private static final String SLUG_PADRAO = "professor";

    private final PerfilPublicoRepository perfilPublicoRepository;
    private final ModalidadeAulaRepository modalidadeAulaRepository;
    private final ProfessorService professorService;

    public PerfilPublicoService(PerfilPublicoRepository perfilPublicoRepository,
            ModalidadeAulaRepository modalidadeAulaRepository, ProfessorService professorService) {
        this.perfilPublicoRepository = perfilPublicoRepository;
        this.modalidadeAulaRepository = modalidadeAulaRepository;
        this.professorService = professorService;
    }

    /**
     * Cria o perfil público inicial do professor. Deve participar da mesma
     * transação do cadastro para garantir atomicidade.
     */
    @Transactional
    public PerfilPublico criarPerfilInicial(UUID professorId, String nomeProfessor) {
        String slug = gerarSlug(nomeProfessor, professorId);
        PerfilPublico perfil = new PerfilPublico(professorId, slug);
        return perfilPublicoRepository.saveAndFlush(perfil);
    }

    @Transactional(readOnly = true)
    public PublicProfileResponse consultarPorUsuario(UUID idUsuario) {
        Professor professor = professorService.obterPorUsuarioId(idUsuario);
        PerfilPublico perfil = perfilPublicoRepository.findByProfessorId(professor.getId())
                .orElseThrow(() -> {
                    log.error("Inconsistência de integridade: professor {} sem perfil público.", professor.getId());
                    return new IllegalStateException("Perfil público não encontrado para o professor autenticado.");
                });

        List<ModalidadePublicaResponse> modalidades = modalidadeAulaRepository.findByProfessorId(professor.getId())
                .stream()
                .map(modalidade -> ModalidadePublicaResponse.de(modalidade, perfil.isMostrarValores()))
                .toList();

        return PublicProfileResponse.de(perfil, professor, modalidades);
    }

    static String gerarSlug(String nomeProfessor, UUID professorId) {
        String base = normalizarBase(nomeProfessor);
        String sufixo = sufixoDoProfessor(professorId);
        return comporSlug(base, sufixo);
    }

    private static String comporSlug(String base, String sufixo) {
        int limiteBase = Math.max(1, LIMITE_SLUG - sufixo.length() - 1);
        String baseLimitada = base.length() > limiteBase ? base.substring(0, limiteBase) : base;
        baseLimitada = removerHifensDasPontas(baseLimitada);
        if (baseLimitada.isEmpty()) {
            baseLimitada = SLUG_PADRAO;
        }
        return baseLimitada + "-" + sufixo;
    }

    private static String normalizarBase(String nomeProfessor) {
        if (nomeProfessor == null) {
            return SLUG_PADRAO;
        }
        String semAcentos = Normalizer.normalize(nomeProfessor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String minusculo = semAcentos.toLowerCase(Locale.ROOT);
        String comHifens = minusculo.replaceAll("[^a-z0-9]+", "-");
        String normalizado = removerHifensDasPontas(comHifens);
        return normalizado.isEmpty() ? SLUG_PADRAO : normalizado;
    }

    private static String sufixoDoProfessor(UUID professorId) {
        String hex = professorId.toString().replace("-", "");
        int tamanho = Math.min(TAMANHO_SUFIXO_UUID, hex.length());
        return hex.substring(0, tamanho);
    }

    private static String removerHifensDasPontas(String valor) {
        int inicio = 0;
        int fim = valor.length();
        while (inicio < fim && valor.charAt(inicio) == '-') {
            inicio++;
        }
        while (fim > inicio && valor.charAt(fim - 1) == '-') {
            fim--;
        }
        return valor.substring(inicio, fim);
    }
}
