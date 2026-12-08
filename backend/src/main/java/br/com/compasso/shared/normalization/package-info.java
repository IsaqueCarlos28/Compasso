/**
 * Normalizadores compartilhados de entrada do Compasso.
 *
 * <p>Normalização não é validação nem sanitização: os métodos deste pacote
 * apenas ajustam representações conhecidas, preservam conteúdo legítimo
 * (acentos, Unicode, emojis, pontuação) e nunca devem ser aplicados a senhas.
 * A estratégia de integração com os DTOs e com o Bean Validation está
 * documentada em {@code docs/development/NORMALIZATION-STRATEGY.md}.</p>
 */
package br.com.compasso.shared.normalization;
