package br.com.compasso.pagina_publica.dto;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.exc.MismatchedInputException;

/** Valida presença das propriedades obrigatórias do snapshot de publicação. */
public class PublicProfilePublicationRequestDeserializer extends ValueDeserializer<PublicProfilePublicationRequest> {

    private static final Set<String> CAMPOS_OBRIGATORIOS = Set.of(
            "slug", "titulo", "apresentacao", "whatsappNumero", "whatsappMensagem",
            "mostrarValores", "emailContato", "telefoneContato", "instagramUrl", "modalidades");
    /** A foto é opcional para manter compatibilidade com snapshots anteriores. */
    private static final Set<String> CAMPOS_PERMITIDOS = Set.of(
            "slug", "titulo", "apresentacao", "fotoUrl", "whatsappNumero", "whatsappMensagem",
            "mostrarValores", "emailContato", "telefoneContato", "instagramUrl", "modalidades");

    @Override
    public PublicProfilePublicationRequest deserialize(JsonParser p, DeserializationContext ctxt) {
        JsonNode node = p.readValueAsTree();
        if (node == null || !node.isObject()) {
            throw MismatchedInputException.from(p, PublicProfilePublicationRequest.class,
                    "Espera-se um objeto JSON para a publicação do perfil.");
        }

        node.properties().forEach(entry -> {
            if (!CAMPOS_PERMITIDOS.contains(entry.getKey())) {
                ctxt.reportInputMismatch(PublicProfilePublicationRequest.class,
                        "Propriedade desconhecida: '%s'.", entry.getKey());
            }
        });

        for (String campo : CAMPOS_OBRIGATORIOS) {
            if (!node.has(campo)) {
                ctxt.reportInputMismatch(PublicProfilePublicationRequest.class,
                        "A propriedade obrigatória '%s' está ausente.", campo);
            }
        }

        String slug = lerString(node.get("slug"), "slug", p, ctxt);
        String titulo = lerString(node.get("titulo"), "titulo", p, ctxt);
        String apresentacao = lerString(node.get("apresentacao"), "apresentacao", p, ctxt);
        String fotoUrl = lerString(node.get("fotoUrl"), "fotoUrl", p, ctxt);
        String whatsappNumero = lerString(node.get("whatsappNumero"), "whatsappNumero", p, ctxt);
        String whatsappMensagem = lerString(node.get("whatsappMensagem"), "whatsappMensagem", p, ctxt);
        Boolean mostrarValores = lerBoolean(node.get("mostrarValores"), "mostrarValores", p, ctxt);
        String emailContato = lerString(node.get("emailContato"), "emailContato", p, ctxt);
        String telefoneContato = lerString(node.get("telefoneContato"), "telefoneContato", p, ctxt);
        String instagramUrl = lerString(node.get("instagramUrl"), "instagramUrl", p, ctxt);
        List<ModalidadePublicacaoRequest> modalidades = lerModalidades(node.get("modalidades"), p, ctxt);

        return new PublicProfilePublicationRequest(slug, titulo, apresentacao, fotoUrl, whatsappNumero,
                whatsappMensagem, mostrarValores, emailContato, telefoneContato, instagramUrl, modalidades);
    }

    private List<ModalidadePublicacaoRequest> lerModalidades(JsonNode node, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isArray()) {
            return ctxt.reportInputMismatch(List.class, "O campo 'modalidades' deve ser um array.");
        }
        List<ModalidadePublicacaoRequest> modalidades = new ArrayList<>();
        for (JsonNode item : node) {
            modalidades.add(ctxt.readTreeAsValue(item, ModalidadePublicacaoRequest.class));
        }
        return modalidades;
    }

    private String lerString(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isString()) {
            return ctxt.reportInputMismatch(String.class, "O campo '%s' deve ser textual.", campo);
        }
        return node.asText();
    }

    private Boolean lerBoolean(JsonNode node, String campo, JsonParser p, DeserializationContext ctxt) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isBoolean()) {
            return ctxt.reportInputMismatch(Boolean.class, "O campo '%s' deve ser booleano.", campo);
        }
        return node.asBoolean();
    }
}
