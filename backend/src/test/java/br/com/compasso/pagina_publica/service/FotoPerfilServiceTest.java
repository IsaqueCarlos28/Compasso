package br.com.compasso.pagina_publica.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import br.com.compasso.pagina_publica.dto.FotoPerfilUploadResponse;
import br.com.compasso.pagina_publica.storage.FotoStorage;
import br.com.compasso.pagina_publica.storage.FotoStorageException;
import br.com.compasso.shared.error.ApiException;
import br.com.compasso.shared.error.ErrorCodes;
import br.com.compasso.shared.error.Exceptions;
import br.com.compasso.shared.error.ValidationError;
import br.com.compasso.usuario.service.UsuarioService;

/**
 * Testes unitários do fluxo de upload com o storage mockado. Nenhum provedor
 * real, credencial ou banco é necessário.
 */
class FotoPerfilServiceTest {

    private static final UUID USUARIO_ID = UUID.fromString("019b9f2d-0000-7000-8000-000000000001");
    private static final byte[] PNG = new byte[] {
            (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x00
    };

    private FotoStorage fotoStorage;
    private UsuarioService usuarioService;
    private FotoPerfilService service;

    @BeforeEach
    void setUp() {
        fotoStorage = mock(FotoStorage.class);
        usuarioService = mock(UsuarioService.class);
        service = new FotoPerfilService(fotoStorage, usuarioService);
    }

    @Test
    void enviaImagemValidaEUsaTipoDetectadoPelaAssinatura() {
        when(fotoStorage.armazenar(eq(USUARIO_ID), eq("image/png"), any(byte[].class)))
                .thenReturn("https://cdn.exemplo.test/fotos/perfil.png");

        FotoPerfilUploadResponse resposta = service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", PNG));

        assertThat(resposta.fotoUrl()).isEqualTo("https://cdn.exemplo.test/fotos/perfil.png");
        verify(usuarioService).garantirContaAtivaParaEscrita(USUARIO_ID);
        verify(fotoStorage).armazenar(eq(USUARIO_ID), eq("image/png"), any(byte[].class));
    }

    @Test
    void rejeitaArquivoVazioSemChamarStorage() {
        assertThatThrownBy(() -> service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", new byte[0])))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(ex.code()).isEqualTo(ErrorCodes.VALIDATION_ERROR);
                    assertThat(ex.errors()).extracting(ValidationError::field).containsExactly("arquivo");
                    assertThat(ex.errors()).extracting(ValidationError::code).containsExactly("REQUIRED");
                });

        verifyNoInteractions(fotoStorage);
    }

    @Test
    void rejeitaArquivoAcimaDoLimiteSemChamarStorage() {
        MultipartFile arquivo = mock(MultipartFile.class);
        when(arquivo.isEmpty()).thenReturn(false);
        when(arquivo.getSize()).thenReturn(FotoPerfilService.TAMANHO_MAXIMO_BYTES + 1);

        assertThatThrownBy(() -> service.enviar(USUARIO_ID, arquivo))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(ex.errors()).extracting(ValidationError::code).containsExactly("INVALID_LENGTH");
                });

        verifyNoInteractions(fotoStorage);
    }

    @Test
    void rejeitaConteudoQueNaoEhImagemSuportada() {
        assertThatThrownBy(() -> service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", "não é imagem".getBytes())))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(ex.errors()).extracting(ValidationError::code).containsExactly("INVALID_FORMAT");
                });

        verifyNoInteractions(fotoStorage);
    }

    @Test
    void retorna503QuandoStorageFalha() {
        when(fotoStorage.armazenar(eq(USUARIO_ID), eq("image/png"), any(byte[].class)))
                .thenThrow(new FotoStorageException("bucket indisponível"));

        assertThatThrownBy(() -> service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", PNG)))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
                    assertThat(ex.code()).isEqualTo(FotoPerfilService.CODIGO_STORAGE_INDISPONIVEL);
                });
    }

    @Test
    void retorna503QuandoStorageDevolveUrlInvalida() {
        when(fotoStorage.armazenar(eq(USUARIO_ID), eq("image/png"), any(byte[].class)))
                .thenReturn("ftp://cdn.exemplo.test/foto.png");

        assertThatThrownBy(() -> service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", PNG)))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
                    assertThat(ex.code()).isEqualTo(FotoPerfilService.CODIGO_STORAGE_INDISPONIVEL);
                });
    }

    @Test
    void naoChamaStorageQuandoContaEstaEncerrada() {
        when(usuarioService.garantirContaAtivaParaEscrita(USUARIO_ID))
                .thenThrow(Exceptions.conflito(ErrorCodes.CONFLICT, "A conta está encerrada."));

        assertThatThrownBy(() -> service.enviar(USUARIO_ID,
                new MockMultipartFile("arquivo", "foto.png", "image/png", PNG)))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.status()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(ex.code()).isEqualTo(ErrorCodes.CONFLICT);
                });

        verifyNoInteractions(fotoStorage);
    }
}
