package br.com.compasso.pagina_publica.storage;

import java.util.UUID;

import org.springframework.stereotype.Component;

/**
 * Implementação de desenvolvimento: o upload fica indisponível até que um
 * provedor real seja configurado.
 *
 * <p>Ela existe para manter a aplicação subindo sem credenciais e para deixar o
 * ponto de integração explícito. O fluxo por URL manual em {@code fotoUrl}
 * continua funcionando normalmente.</p>
 *
 * <p>TODO(storage): substituir esta classe por uma implementação real ou
 * remover/desativar este bean e registrar outro {@link FotoStorage}. Se houver
 * mais de uma implementação, marque a real como {@code @Primary}.</p>
 */
@Component
public class FotoStorageNaoConfigurado implements FotoStorage {

    @Override
    public String armazenar(UUID usuarioId, String contentType, byte[] conteudo) {
        throw new FotoStorageException("O armazenamento de fotos ainda não foi configurado.");
    }
}
