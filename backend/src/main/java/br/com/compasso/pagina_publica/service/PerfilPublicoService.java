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
import br.com.compasso.pagina_publica.entity.PerfilPublico;
import br.com.compasso.pagina_publica.entity.PerfilPublicoModalidade;
import br.com.compasso.pagina_publica.repository.PerfilPublicoModalidadeRepository;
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
    private static final Set<String> FORMATOS_PERMITIDOS = Set.of("PARTICULAR", "GRUPO");

    private final PerfilPublicoRepository perfilPublicoRepository;
    private final PerfilPublicoModalidadeRepository modalidadeRepository;
    private final ProfessorService professorService;
    private final UsuarioService usuarioService;

    public PerfilPublicoService(PerfilPublicoRepository perfilPublicoRepository,
            PerfilPublicoModalidadeRepository modalidadeRepository, ProfessorService professorService,
            UsuarioService usuarioService) {
        this.perfilPublicoRepository = perfilPublicoRepository;
        this.modalidadeRepository = modalidadeRepository;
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

        List<ModalidadePublicaResponse> modalidades = montarModalidadesAdministrativas(perfil.getId());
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

        List<ModalidadePublicadaResponse> modalidades = modalidadeRepository
                .findByPerfilIdAndPublicadaTrue(perfil.getId())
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
        aplicarModalidades(perfil.getId(), request);

        Professor professorAtualizado = professorService.obterPorUsuarioId(idUsuario);
        List<ModalidadePublicaResponse> modalidades = montarModalidadesAdministrativas(perfil.getId());
        return PublicProfileResponse.de(perfil, professorAtualizado, modalidades);
    }

    private List<ModalidadePublicaResponse> montarModalidadesAdministrativas(UUID perfilId) {
        return modalidadeRepository.findByPerfilId(perfilId)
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
            List<String> formatos = modalidade.formatosPublicos();
            if (formatos == null || formatos.isEmpty()) {
                erros.add(new ValidationError(prefixo + ".formatosPublicos", "REQUIRED",
                        "Informe ao menos um formato de divulgação."));
            } else {
                Set<String> normalizados = new HashSet<>();
                for (String formato : formatos) {
                    String f = formato == null ? "" : formato.trim().toUpperCase(Locale.ROOT);
                    if (!FORMATOS_PERMITIDOS.contains(f)) {
                        erros.add(new ValidationError(prefixo + ".formatosPublicos", "INVALID_VALUE",
                                "Formato de divulgação inválido."));
                        break;
                    }
                    if (!normalizados.add(f)) {
                        erros.add(new ValidationError(prefixo + ".formatosPublicos", "DUPLICATE_VALUE",
                                "Os formatos de divulgação não podem se repetir."));
                        break;
                    }
                }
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

    private void aplicarModalidades(UUID perfilId, PublicProfilePublicationRequest request) {
        List<PerfilPublicoModalidade> existentes = modalidadeRepository.findByPerfilId(perfilId);
        Map<UUID, PerfilPublicoModalidade> existentesPorId = new HashMap<>();
        for (PerfilPublicoModalidade modalidade : existentes) {
            existentesPorId.put(modalidade.getId(), modalidade);
        }

        Set<UUID> idsNoSnapshot = new HashSet<>();
        List<PerfilPublicoModalidade> paraSalvar = new ArrayList<>();
        List<ModalidadePublicacaoRequest> modalidades = request.modalidades() == null ? List.of() : request.modalidades();

        for (ModalidadePublicacaoRequest item : modalidades) {
            Set<String> formatos = normalizarFormatos(item.formatosPublicos());
            Integer duracaoMinutos = item.duracaoMinutos();
            boolean publicada = Boolean.TRUE.equals(item.publicada());
            BigDecimal valorAplicar = item.valorReferencia();

            if (item.id() == null) {
                PerfilPublicoModalidade nova = new PerfilPublicoModalidade(perfilId, item.nome().trim(),
                        normalizarOpcional(item.descricao()), valorAplicar, duracaoMinutos, publicada, formatos);
                paraSalvar.add(nova);
                continue;
            }

            PerfilPublicoModalidade existente = existentesPorId.get(item.id());
            if (existente == null || !existente.getPerfilId().equals(perfilId)) {
                throw Exceptions.naoEncontrado("Modalidade não encontrada.");
            }
            idsNoSnapshot.add(item.id());
            existente.atualizar(item.nome().trim(), normalizarOpcional(item.descricao()), valorAplicar,
                    duracaoMinutos, publicada, formatos);
            paraSalvar.add(existente);
        }

        List<PerfilPublicoModalidade> paraRemover = new ArrayList<>();
        for (PerfilPublicoModalidade existente : existentes) {
            if (!idsNoSnapshot.contains(existente.getId())) {
                paraRemover.add(existente);
            }
        }

        if (!paraRemover.isEmpty()) {
            modalidadeRepository.deleteAll(paraRemover);
        }
        if (!paraSalvar.isEmpty()) {
            modalidadeRepository.saveAllAndFlush(paraSalvar);
        }
    }

    private Set<String> normalizarFormatos(List<String> formatos) {
        Set<String> out = new HashSet<>();
        if (formatos == null) return out;
        for (String formato : formatos) {
            if (formato == null) continue;
            out.add(formato.trim().toUpperCase(Locale.ROOT));
        }
        return out;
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
        perfilPublicoRepository.findByProfessorId(professorId)
                .ifPresent(perfil -> modalidadeRepository.deleteAll(modalidadeRepository.findByPerfilId(perfil.getId())));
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
