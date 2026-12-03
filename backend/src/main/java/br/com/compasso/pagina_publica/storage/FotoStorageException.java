package br.com.compasso.pagina_publica.storage;

/** Falha controlada ao enviar a imagem para o provedor de storage. */
public class FotoStorageException extends RuntimeException {

    public FotoStorageException(String message) {
        super(message);
    }

    public FotoStorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
