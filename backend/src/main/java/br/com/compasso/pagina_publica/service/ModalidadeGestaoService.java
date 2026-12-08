package br.com.compasso.pagina_publica.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.compasso.pagina_publica.dto.ModalidadeCreateRequest;
import br.com.compasso.pagina_publica.dto.ModalidadeGestaoResponse;
import br.com.compasso.pagina_publica.entity.ModalidadeAula;
import br.com.compasso.pagina_publica.repository.ModalidadeAulaRepository;
import br.com.compasso.professor.entity.Professor;
import br.com.compasso.professor.service.ProfessorService;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.shared.normalization.TextoNormalizer;
import br.com.compasso.usuario.service.UsuarioService;
import tools.jackson.databind.JsonNode;

@Service
public class ModalidadeGestaoService {

    private final ModalidadeAulaRepository modalidadeAulaRepository;
    private final ProfessorService professorService;
    private final UsuarioService usuarioService;

    public ModalidadeGestaoService(ModalidadeAulaRepository modalidadeAulaRepository,
            ProfessorService professorService,
            UsuarioService usuarioService) {
        this.modalidadeAulaRepository = modalidadeAulaRepository;
        this.professorService = professorService;
        this.usuarioService = usuarioService;
    }

    @Transactional(readOnly = true)
    public List<ModalidadeGestaoResponse> listar(UUID usuarioId) {
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        return modalidadeAulaRepository.findByProfessorId(professor.getId()).stream()
                .map(ModalidadeGestaoResponse::de)
                .toList();
    }

    @Transactional
    public ModalidadeGestaoResponse criar(UUID usuarioId, ModalidadeCreateRequest req) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        if (req == null) throw Exceptions.requisicaoInvalida("Requisição inválida.", List.of());
        String nome = validarNome(req.nome());
        String descricao = validarDescricao(req.descricao());
        BigDecimal valor = validarValor(req.valorReferencia());
        Integer duracao = validarDuracao(req.duracaoMinutos());
        String freq = normalizarFrequencia(req.frequenciaCobrancaPadrao());
        ModalidadeAula m = new ModalidadeAula(professor.getId(), nome, descricao, valor, duracao, freq, true);
        return ModalidadeGestaoResponse.de(modalidadeAulaRepository.save(m));
    }

    @Transactional
    public ModalidadeGestaoResponse atualizar(UUID usuarioId, UUID modalidadeId, JsonNode body) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        ModalidadeAula m = modalidadeAulaRepository.findByIdAndProfessorId(modalidadeId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Modalidade não encontrada."));
        if (body == null || !body.isObject()) {
            throw Exceptions.requisicaoInvalida("Requisição inválida.", List.of());
        }
        String nome = m.getNome();
        String descricao = m.getDescricao();
        BigDecimal valor = m.getValorReferencia();
        Integer duracao = m.getDuracaoMinutos();
        String freq = m.getFrequenciaCobrancaPadrao();
        boolean ativa = m.isAtiva();

        if (body.has("nome")) {
            nome = validarNome(textoOuNull(body.get("nome")));
        }
        if (body.has("descricao")) {
            descricao = validarDescricao(textoOuNull(body.get("descricao")));
        }
        if (body.has("valorReferencia")) {
            valor = validarValor(numeroOuNull(body.get("valorReferencia")));
        }
        if (body.has("duracaoMinutos")) {
            duracao = validarDuracao(inteiroOuNull(body.get("duracaoMinutos")));
        }
        if (body.has("frequenciaCobrancaPadrao")) {
            freq = normalizarFrequencia(textoOuNull(body.get("frequenciaCobrancaPadrao")));
        }
        if (body.has("ativa")) {
            JsonNode n = body.get("ativa");
            if (n == null || !n.isBoolean() || !n.asBoolean()) {
                throw Exceptions.requisicaoInvalida("Use DELETE para desativar.",
                        List.of(new ValidationError("ativa", "INVALID_VALUE", "Use DELETE para desativar a modalidade.")));
            }
            ativa = true;
        }

        m.atualizar(nome, descricao, valor, duracao, freq, ativa);
        return ModalidadeGestaoResponse.de(modalidadeAulaRepository.save(m));
    }

    @Transactional
    public void desativar(UUID usuarioId, UUID modalidadeId) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        Professor professor = professorService.obterPorUsuarioId(usuarioId);
        ModalidadeAula m = modalidadeAulaRepository.findByIdAndProfessorId(modalidadeId, professor.getId())
                .orElseThrow(() -> Exceptions.naoEncontrado("Modalidade não encontrada."));
        if (m.isAtiva()) {
            m.desativar();
            modalidadeAulaRepository.save(m);
        }
    }

    private String validarNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw Exceptions.requisicaoInvalida("Nome é obrigatório.",
                    List.of(new ValidationError("nome", "REQUIRED", "O nome é obrigatório.")));
        }
        String n = TextoNormalizer.aparar(nome);
        if (n.length() > 100) {
            throw Exceptions.requisicaoInvalida("Nome inválido.",
                    List.of(new ValidationError("nome", "INVALID_VALUE", "O nome deve ter no máximo 100 caracteres.")));
        }
        return n;
    }

    private String validarDescricao(String d) {
        String descricao = TextoNormalizer.aparar(d);
        if (descricao == null) return null;
        if (descricao.length() > 500) {
            throw Exceptions.requisicaoInvalida("Descrição inválida.",
                    List.of(new ValidationError("descricao", "INVALID_VALUE", "A descrição deve ter no máximo 500 caracteres.")));
        }
        return descricao;
    }

    private BigDecimal validarValor(BigDecimal v) {
        if (v != null && v.signum() < 0) {
            throw Exceptions.requisicaoInvalida("Valor inválido.",
                    List.of(new ValidationError("valorReferencia", "INVALID_VALUE", "O valor não pode ser negativo.")));
        }
        return v;
    }

    private Integer validarDuracao(Integer d) {
        if (d != null && d < 1) {
            throw Exceptions.requisicaoInvalida("Duração inválida.",
                    List.of(new ValidationError("duracaoMinutos", "INVALID_VALUE", "A duração deve ser maior que zero.")));
        }
        return d;
    }

    private String normalizarFrequencia(String f) {
        if (f == null || f.isBlank()) return null;
        String n = f.trim().toLowerCase();
        if (n.equals("mensal") || n.equals("por_aula")) return n;
        throw Exceptions.requisicaoInvalida("Frequência inválida.",
                List.of(new ValidationError("frequenciaCobrancaPadrao", "INVALID_VALUE", "Frequência inválida.")));
    }

    private String textoOuNull(JsonNode n) {
        if (n == null || n.isNull()) return null;
        return n.asText();
    }

    private BigDecimal numeroOuNull(JsonNode n) {
        if (n == null || n.isNull()) return null;
        if (!n.isNumber()) {
            throw Exceptions.requisicaoInvalida("Valor inválido.",
                    List.of(new ValidationError("valorReferencia", "INVALID_VALUE", "O valor deve ser numérico.")));
        }
        return n.decimalValue();
    }

    private Integer inteiroOuNull(JsonNode n) {
        if (n == null || n.isNull()) return null;
        if (!n.isInt()) {
            throw Exceptions.requisicaoInvalida("Duração inválida.",
                    List.of(new ValidationError("duracaoMinutos", "INVALID_VALUE", "A duração deve ser inteira.")));
        }
        return n.asInt();
    }
}
