package br.com.compasso.financeiro.dto;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

/** Representa??o de cobran?a conforme o schema {@code Cobranca} do contrato. */
public class CobrancaResponse {

    private static final ZoneId ZONA_CALENDARIO = ZoneId.of("America/Sao_Paulo");

    private final UUID id;
    private final UUID alunoId;
    private final String alunoNome;
    private final UUID planoId;
    private final String modalidadeNome;
    private final UUID aulaId;
    private final BigDecimal valor;
    private final LocalDate periodoInicio;
    private final LocalDate periodoFim;
    private final LocalDate vencimentoEm;
    private final String status;
    private final String situacao;
    private final LocalDate recebidoEm;
    private final String formaPagamento;

    public CobrancaResponse(UUID id, UUID alunoId, String alunoNome, UUID planoId, String modalidadeNome, UUID aulaId,
            BigDecimal valor, LocalDate periodoInicio, LocalDate periodoFim,
            LocalDate vencimentoEm, String status, String situacao, LocalDate recebidoEm, String formaPagamento) {
        this.id = id;
        this.alunoId = alunoId;
        this.alunoNome = alunoNome;
        this.planoId = planoId;
        this.modalidadeNome = modalidadeNome;
        this.aulaId = aulaId;
        this.valor = valor;
        this.periodoInicio = periodoInicio;
        this.periodoFim = periodoFim;
        this.vencimentoEm = vencimentoEm;
        this.status = status;
        this.situacao = situacao;
        this.recebidoEm = recebidoEm;
        this.formaPagamento = formaPagamento;
    }

    public static CobrancaResponse de(br.com.compasso.financeiro.entity.Cobranca cobranca, Clock clock,
            String alunoNome, String modalidadeNome) {
        String situacao = calcularSituacao(cobranca, clock);
        return new CobrancaResponse(
                cobranca.getId(),
                cobranca.getAlunoId(),
                alunoNome,
                cobranca.getPlanoId(),
                modalidadeNome,
                cobranca.getAulaId(),
                cobranca.getValor(),
                cobranca.getPeriodoInicio(),
                cobranca.getPeriodoFim(),
                cobranca.getVencimentoEm(),
                cobranca.getStatus().toString(),
                situacao,
                cobranca.getDataPagamento(),
                cobranca.getFormaPagamento());
    }

    public static CobrancaResponse de(br.com.compasso.financeiro.entity.Cobranca cobranca, Clock clock) {
        return de(cobranca, clock, "", "");
    }

    public static CobrancaResponse de(br.com.compasso.financeiro.entity.Cobranca cobranca) {
        return de(cobranca, Clock.systemDefaultZone(), "", "");
    }

    private static String calcularSituacao(br.com.compasso.financeiro.entity.Cobranca cobranca, Clock clock) {
        if (cobranca.getStatus() != br.com.compasso.financeiro.entity.CobrancaStatus.PENDENTE) {
            return cobranca.getStatus().toString();
        }
        LocalDate hoje = LocalDate.now(clock.withZone(ZONA_CALENDARIO));
        if (cobranca.getVencimentoEm() != null && cobranca.getVencimentoEm().isBefore(hoje)) {
            return "EM_ATRASO";
        }
        return "PENDENTE";
    }

    public UUID getId() { return id; }
    public UUID getAlunoId() { return alunoId; }
    public String getAlunoNome() { return alunoNome; }
    public UUID getPlanoId() { return planoId; }
    public String getModalidadeNome() { return modalidadeNome; }
    public UUID getAulaId() { return aulaId; }
    public BigDecimal getValor() { return valor; }
    public LocalDate getPeriodoInicio() { return periodoInicio; }
    public LocalDate getPeriodoFim() { return periodoFim; }
    public LocalDate getVencimentoEm() { return vencimentoEm; }
    public String getStatus() { return status; }
    public String getSituacao() { return situacao; }
    public LocalDate getRecebidoEm() { return recebidoEm; }
    public String getFormaPagamento() { return formaPagamento; }
}
