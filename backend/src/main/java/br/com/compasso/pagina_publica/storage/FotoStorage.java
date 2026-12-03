package br.com.compasso.pagina_publica.storage;

import java.util.UUID;

/**
 * Contrato mínimo para armazenar a foto de perfil em um provedor externo.
 *
 * <p>A implementação real deve ser configurada por variáveis de ambiente e
 * devolver uma URL pública {@code http} ou {@code https}. Nenhuma credencial
 * deve ser persistida no banco ou devolvida ao frontend.</p>
 *
 * <p>TODO(storage): criar a implementação real (S3, Supabase Storage, etc.)
 * quando as credenciais estiverem disponíveis. A implementação padrão atual
 * apenas sinaliza que o storage ainda não foi configurado.</p>
 */
public interface FotoStorage {

    /**
     * Armazena a imagem e devolve a URL pública.
     *
     * @param usuarioId   dono da foto; deve isolar o caminho por professor
     * @param contentType tipo real detectado no back-end (image/jpeg, image/png ou image/webp)
     * @param conteudo    bytes da imagem já validados
     */
    String armazenar(UUID usuarioId, String contentType, byte[] conteudo);
}
