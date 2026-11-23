package br.com.compasso.application.dto;

/** Arquivo CSV completo da exportação de conta (RF44), pronto para resposta HTTP. */
public record ExportacaoContaArquivo(String nomeArquivo, byte[] conteudo) {
}
