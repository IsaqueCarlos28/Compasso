package br.com.compasso.pagina_publica.service;

import java.math.BigDecimal;
import java.net.URI;
import java.text.Normalizer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.dto.ModalidadePublicaResponse;
import br.com.compasso.pagina_publica.dto.ModalidadePublicadaResponse;
import br.com.compasso.pagina_publica.dto.ModalidadePublicacaoRequest;
import br.com.compasso.pagina_publica.dto.PublicPageResponse;
import br.com.compasso.pagina_publica.dto.PublicProfilePublicationRequest;
import br.com.compasso.pagina_publica.dto.PublicProfileResponse;
import br.com.compasso.pagina_publica.entity.ModalidadeAula;
import br.com.compasso.pagina_publica.entity.PerfilPublico;
import br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository;
import br.com.compasso.pagina_publica.repository.PerfilPublicoRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.usuario.service.UsuarioService;

/** Serviço público do perfil público. */
@Service
public class PerfilPublicoService {

    private static final Logger log = LoggerFactory.getLogger(PerfilPublicoService.class);
    private static final int LIMITE_SLUG = 120;
    private static final int TAMANHO_SUFIXO_UUID = 12;
    private static final String SLUG_PADRAO = "professor";
    private static final Set<String> FORMATOS_PERMITIDOS = Set.of("INDIVIDUAL", "GRUPO", "PERSONALIZADO");

    private final PerfilPublicoRepository perfilPublicoRepository;
    private final ModalidadeAulaRepository modalidadeAulaRepository;
    private final ProfessorService professorService;
    private final UsuarioService usuarioService;

    public PerfilPublicoService(PerfilPublicoRepository perfilPublicoRepository,
            ModalidadeAulaRepository modalidadeAulaRepository, ProfessorService professorService,
            UsuarioService usuarioService) {
        this.perfilPublicoRepository = perfilPublicoRepository;
        this.modalidadeAulaRepository = modalidadeAulaRepository;
        this.professorService = professorService;
        this.usuarioService = usuarioService;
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

        List<ModalidadePublicaResponse> modalidades = montarModalidadesAdministrativas(professor.getId());
        return PublicProfileResponse.de(perfil, professor, modalidades);
    }

    @Transactional(readOnly = true)
    public PerfilPublico obterPublicadoPorSlug(String slug) {
        return perfilPublicoRepository.findBySlugAndPublicadoTrue(slug)
                .orElseThrow(() -> Exceptions.naoEncontrado("Página pública não encontrada."));
    }

    @Transactional(readOnly = true)
    public PublicPageResponse consultarPorSlug(String slug) {
        PerfilPublico perfil = perfilPublicoRepository.findBySlugAndPublicadoTrue(slug)
                .orElseThrow(() -> Exceptions.naoEncontrado("Página pública não encontrada."));

        Professor professor = professorService.obterPorId(perfil.getProfessorId());

        List<ModalidadePublicadaResponse> modalidades = modalidadeAulaRepository
                .findByProfessorIdAndPublicadaTrue(professor.getId())
                .stream()
                .map(modalidade -> ModalidadePublicadaResponse.publica(modalidade, perfil.isMostrarValores()))
                .toList();

        return PublicPageResponse.de(perfil, professor, modalidades);
    }

    @Transactional
    public PublicProfileResponse publicar(UUID idUsuario, PublicProfilePublicationRequest request) {
        usuarioService.garantirContaAtivaParaEscrita(idUsuario);
        Professor professor = professorService.obterPorUsuarioId(idUsuario);
        PerfilPublico perfil = perfilPublicoRepository.findByProfessorId(professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Perfil público não encontrado para a conta autenticada."));

        List<ValidationError> erros = new ArrayList<>();
        validarCampos(request, erros);
        if (!erros.isEmpty()) {
            throw Exceptions.requisicaoInvalida("Um ou mais campos são inválidos.", erros);
        }

        Instant agora = Instant.now();
        aplicarPerfil(perfil, request, agora);
        aplicarModalidades(professor.getId(), request, agora);

        // Recarrega professor para refletir canais atualizados na mesma transação.
        Professor professorAtualizado = professorService.obterPorUsuarioId(idUsuario);
        List<ModalidadePublicaResponse> modalidades = montarModalidadesAdministrativas(professor.getId());
        return PublicProfileResponse.de(perfil, professorAtualizado, modalidades);
    }

    private List<ModalidadePublicaResponse> montarModalidadesAdministrativas(UUID professorId) {
        return modalidadeAulaRepository.findByProfessorId(professorId)
                .stream()
                .map(ModalidadePublicaResponse::administrativa)
                .toList();
    }

    private void validarCampos(PublicProfilePublicationRequest request, List<ValidationError> erros) {
        if (request.slug() != null && request.slug().isBlank()) {
            erros.add(new ValidationError("slug", "REQUIRED", "O slug não pode ser vazio."));
        } else if (request.slug() != null && SlugsReservados.isReservado(request.slug())) {
            erros.add(new ValidationError("slug", "INVALID_VALUE", "O slug informado é reservado."));
        }
        if (request.instagramUrl() != null && !request.instagramUrl().isBlank() && !uriValida(request.instagramUrl())) {
            erros.add(new ValidationError("instagramUrl", "INVALID_FORMAT",
                    "Informe uma URL de Instagram válida."));
        }

        Set<UUID> idsVistos = new HashSet<>();
        List<ModalidadePublicacaoRequest> modalidades = request.modalidades() == null ? List.of() : request.modalidades();
        for (int i = 0; i < modalidades.size(); i++) {
            ModalidadePublicacaoRequest modalidade = modalidades.get(i);
            String prefixo = "modalidades[" + i + "]";
            if (modalidade == null) {
                erros.add(new ValidationError(prefixo, "REQUIRED", "A modalidade não pode ser nula."));
                continue;
            }
            if (modalidade.id() != null && !idsVistos.add(modalidade.id())) {
                erros.add(new ValidationError(prefixo + ".id", "DUPLICATE_VALUE",
                        "A mesma modalidade não pode ser informada mais de uma vez no snapshot."));
            }
            if (modalidade.formato() == null || !FORMATOS_PERMITIDOS.contains(modalidade.formato().toUpperCase(Locale.ROOT))) {
                erros.add(new ValidationError(prefixo + ".formato", "INVALID_VALUE",
                        "O formato da modalidade é inválido."));
            }
            if (Boolean.FALSE.equals(request.mostrarValores()) && modalidade.valor() != null) {
                erros.add(new ValidationError(prefixo + ".valor", "INVALID_VALUE",
                        "Valores de modalidade só podem ser publicados quando mostrarValores está ativado."));
            }
        }
    }

    private boolean uriValida(String valor) {
        try {
            URI uri = URI.create(valor.trim());
            String scheme = uri.getScheme();
            return scheme != null && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    && uri.getHost() != null && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private void aplicarPerfil(PerfilPublico perfil, PublicProfilePublicationRequest request, Instant agora) {
        String slug = request.slug().trim();
        validarSlugDisponivel(slug, perfil.getProfessorId());

        perfil.publicar(
                slug,
                normalizarOpcional(request.titulo()),
                normalizarOpcional(request.apresentacao()),
                normalizarOpcional(request.whatsappNumero()),
                normalizarOpcional(request.whatsappMensagem()),
                Boolean.TRUE.equals(request.mostrarValores()),
                agora);
        try {
            perfilPublicoRepository.saveAndFlush(perfil);
        } catch (DataIntegrityViolationException ex) {
            if (violacaoUnicidadeSlug(ex)) {
                throw Exceptions.conflito(ErrorCodes.CONFLICT, "O slug informado já está em uso.");
            }
            throw ex;
        }
    }

    private void validarSlugDisponivel(String slug, UUID professorId) {
        Optional<PerfilPublico> existente = perfilPublicoRepository.findBySlug(slug);
        if (existente.isPresent() && !existente.get().getProfessorId().equals(professorId)) {
            throw Exceptions.conflito(ErrorCodes.CONFLICT, "O slug informado já está em uso.");
        }
    }

    private boolean violacaoUnicidadeSlug(DataIntegrityViolationException ex) {
        Throwable atual = ex;
        while (atual != null) {
            String mensagem = atual.getMessage();
            if (mensagem != null && mensagem.contains("uq_perfil_slug")) {
                return true;
            }
            atual = atual.getCause();
        }
        return false;
    }

    private void aplicarModalidades(UUID professorId, PublicProfilePublicationRequest request, Instant agora) {
        List<ModalidadeAula> existentes = modalidadeAulaRepository.findByProfessorId(professorId);
        Map<UUID, ModalidadeAula> existentesPorId = new HashMap<>();
        for (ModalidadeAula modalidade : existentes) {
            existentesPorId.put(modalidade.getId(), modalidade);
        }

        boolean exibirValores = Boolean.TRUE.equals(request.mostrarValores());
        Set<UUID> idsNoSnapshot = new HashSet<>();
        List<ModalidadeAula> paraSalvar = new ArrayList<>();
        List<ModalidadePublicacaoRequest> modalidades = request.modalidades() == null ? List.of() : request.modalidades();

        for (ModalidadePublicacaoRequest item : modalidades) {
            String formato = item.formato().trim().toLowerCase(Locale.ROOT);
            Integer duracaoMinutos = item.duracaoMinutos();
            boolean publicada = Boolean.TRUE.equals(item.publicada());

            if (item.id() == null) {
                BigDecimal valorAplicar = exibirValores ? item.valor() : null;
                Instant valorAtualizadoEm = valorAplicar != null ? agora : null;
                ModalidadeAula nova = new ModalidadeAula(professorId, item.nome().trim(), formato,
                        normalizarOpcional(item.descricao()), valorAplicar, valorAtualizadoEm, duracaoMinutos, publicada);
                paraSalvar.add(nova);
                continue;
            }

            ModalidadeAula existente = existentesPorId.get(item.id());
            if (existente == null) {
                // Não expõe existência de modalidade de outro professor.
                throw Exceptions.naoEncontrado("Modalidade não encontrada.");
            }
            idsNoSnapshot.add(item.id());

            BigDecimal valorAplicar;
            Instant valorAtualizadoEm;
            if (exibirValores) {
                valorAplicar = item.valor();
                valorAtualizadoEm = calcularValorAtualizadoEm(existente, valorAplicar, agora);
            } else {
                // Exibição desativada: preserva preço e data persistidos; o snapshot envia valor null.
                valorAplicar = existente.getValor();
                valorAtualizadoEm = existente.getValorAtualizadoEm();
            }

            existente.atualizar(item.nome().trim(), formato, normalizarOpcional(item.descricao()), valorAplicar,
                    valorAtualizadoEm, duracaoMinutos, publicada);
            paraSalvar.add(existente);
        }

        for (ModalidadeAula existente : existentes) {
            if (!idsNoSnapshot.contains(existente.getId())) {
                existente.despublicar();
                paraSalvar.add(existente);
            }
        }

        modalidadeAulaRepository.saveAllAndFlush(paraSalvar);
    }

    private Instant calcularValorAtualizadoEm(ModalidadeAula existente, BigDecimal novoValor, Instant agora) {
        BigDecimal valorAtual = existente.getValor();
        if (mesmoValor(valorAtual, novoValor)) {
            return existente.getValorAtualizadoEm();
        }
        return novoValor != null ? agora : null;
    }

    private boolean mesmoValor(BigDecimal a, BigDecimal b) {
        if (a == null || b == null) {
            return a == null && b == null;
        }
        return a.compareTo(b) == 0;
    }

    private String normalizarOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String normalizado = valor.trim();
        return normalizado.isEmpty() ? null : normalizado;
    }

    static String gerarSlug(String nomeProfessor, UUID professorId) {
        String base = normalizarBase(nomeProfessor);
        String sufixo = sufixoDoProfessor(professorId);
        return comporSlug(base, sufixo);
    }

    @Transactional
    public void removerPorProfessorId(UUID professorId) {
        perfilPublicoRepository.deleteByProfessorId(professorId);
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
