import { useState } from 'react'
import { Button, Card, Notice, Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { useAlunoCobrancas } from '../hooks/useAlunoCobrancas'
import type { StatusCobranca } from '../types'

const statusLabel: Record<StatusCobranca, string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
}

const situacaoLabel: Record<string, string> = {
  PENDENTE: 'Pendente',
  EM_ATRASO: 'Em atraso',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function AlunoCobrancasSection({ alunoId, refreshKey = 0 }: { alunoId: string; refreshKey?: number }) {
  const [page, setPage] = useState(0)
  const { data, isLoading, error, refetch } = useAlunoCobrancas(alunoId, page, 20, refreshKey)

  if (isLoading) return <p className="text-sm text-[var(--muted)]">Carregando cobranças...</p>
  if (error) {
    return (
      <Notice variant="error" live="polite" title="Erro ao carregar cobranças">
        <p>Não foi possível carregar as cobranças do aluno.</p>
        <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
      </Notice>
    )
  }
  if (!data || data.content.length === 0) {
    return <Notice variant="info" title="Sem cobranças">Este aluno ainda não possui cobranças registradas.</Notice>
  }

  return (
    <Card title="Cobranças" description={`${data.totalElements} cobrança(s) encontrada(s).`}>
      <Table caption="Cobranças do aluno">
        <TableHead>
          <TableRow>
            <Th>Vencimento</Th>
            <Th>Valor</Th>
            <Th>Status</Th>
            <Th>Situação</Th>
            <Th>Recebimento</Th>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.content.map((c) => (
            <TableRow key={c.id}>
              <Td>{formatDate(c.vencimentoEm)}</Td>
              <Td>{formatCurrency(c.valor)}</Td>
              <Td>{statusLabel[c.status]}</Td>
              <Td>{c.situacao ? (situacaoLabel[c.situacao] ?? c.situacao) : statusLabel[c.status]}</Td>
              <Td>{formatDate(c.recebidoEm)}</Td>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">Página {data.page + 1} de {Math.max(data.totalPages, 1)}</p>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={data.first} onClick={() => setPage((p) => Math.max(0, p - 1))}>Anterior</Button>
          <Button variant="secondary" disabled={data.last} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
        </div>
      </div>
    </Card>
  )
}
