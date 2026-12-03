package br.com.compasso.pagina_publica.service;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import br.com.compasso.pagina_publica.dto.FotoPerfilUploadResponse;
import br.com.compasso.pagina_publica.storage.FotoStorage;
import br.com.compasso.pagina_publica.storage.FotoStorageException;
import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.usuario.service.UsuarioService;

/**
 * Prepara o upload da foto de perfil sem acoplar o domínio a um provedor de
 * storage específico.
 *
 * <p>O arquivo é validado no back-end (tamanho, tipo real por assinatura e URL
 * devolvida) antes de ser entregue ao {@link FotoStorage}. O contrato de
 * publicação continua usando {@code fotoUrl}; este endpoint apenas devolve a URL
 * que o frontend deve colocar no snapshot.</p>
 */
@Service
public class FotoPerfilService {

    static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;
    static final String CODIGO_STORAGE_INDISPONIVEL = "FOTO_STORAGE_INDISPONIVEL";

    private static final Logger log = LoggerFactory.getLogger(FotoPerfilService.class);
    private static final int TAMANHO_MAXIMO_URL = 1000;
    private static final Set<String> TIPOS_PERMITIDOS = Set.of(
            "image/jpeg", "image/png", "image/webp");

    private final FotoStorage fotoStorage;
    private final UsuarioService usuarioService;

    public FotoPerfilService(FotoStorage fotoStorage, UsuarioService usuarioService) {
        this.fotoStorage = fotoStorage;
        this.usuarioService = usuarioService;
    }

    public FotoPerfilUploadResponse enviar(UUID usuarioId, MultipartFile arquivo) {
        usuarioService.garantirContaAtivaParaEscrita(usuarioId);
        validarArquivo(arquivo);

        byte[] conteudo;
        try {
            conteudo = arquivo.getBytes();
        } catch (IOException ex) {
            throw erroCampo("arquivo", "INVALID_FORMAT", "Não foi possível ler a imagem enviada.");
        }

        String contentType = detectarTipo(conteudo);
        if (contentType == null || !TIPOS_PERMITIDOS.contains(contentType)) {
            throw erroCampo("arquivo", "INVALID_FORMAT",
                    "Envie uma imagem JPEG, PNG ou WebP válida.");
        }

        String url;
        try {
            url = fotoStorage.armazenar(usuarioId, contentType, conteudo);
        } catch (FotoStorageException ex) {
            log.warn("Falha ao armazenar foto de perfil do usuário {}.", usuarioId, ex);
            throw storageIndisponivel();
        }

        if (!urlValida(url)) {
            log.error("Storage de fotos retornou URL inválida para o usuário {}.", usuarioId);
            throw storageIndisponivel();
        }

        return new FotoPerfilUploadResponse(url.trim());
    }

    private void validarArquivo(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw erroCampo("arquivo", "REQUIRED", "Selecione uma imagem para enviar.");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw erroCampo("arquivo", "INVALID_LENGTH", "A imagem deve ter no máximo 5 MB.");
        }
    }

    private String detectarTipo(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 'P'
                && bytes[2] == 'N'
                && bytes[3] == 'G'
                && (bytes[4] & 0xFF) == 0x0D
                && (bytes[5] & 0xFF) == 0x0A
                && (bytes[6] & 0xFF) == 0x1A
                && (bytes[7] & 0xFF) == 0x0A) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R'
                && bytes[1] == 'I'
                && bytes[2] == 'F'
                && bytes[3] == 'F'
                && bytes[8] == 'W'
                && bytes[9] == 'E'
                && bytes[10] == 'B'
                && bytes[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    private boolean urlValida(String url) {
        if (url == null || url.isBlank() || url.trim().length() > TAMANHO_MAXIMO_URL) {
            return false;
        }
        try {
            URI uri = URI.create(url.trim());
            String scheme = uri.getScheme();
            return scheme != null
                    && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    && uri.getHost() != null
                    && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private ApiException erroCampo(String campo, String codigo, String mensagem) {
        return Exceptions.requisicaoInvalida(
                "Um ou mais campos são inválidos.",
                List.of(new ValidationError(campo, codigo, mensagem)));
    }

    private ApiException storageIndisponivel() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, CODIGO_STORAGE_INDISPONIVEL,
                "O upload de fotos está temporariamente indisponível. Tente novamente mais tarde.");
    }
}
