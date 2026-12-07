package br.com.compasso.agenda.dto;

/**
 * Resposta da verificação de existência de aulas do professor autenticado.
 *
 * <p>Retorna apenas um booleano, sem expor dados das aulas, e considera
 * qualquer aula registrada pelo professor — inclusive canceladas — pois o
 * consumo previsto é o passo "agendar primeira aula" do onboarding: o passo
 * indica se o professor já cadastrou aulas, não se há aulas ativas no momento.</p>
 */
public record AulaExistenciaResponse(boolean existe) {
}
