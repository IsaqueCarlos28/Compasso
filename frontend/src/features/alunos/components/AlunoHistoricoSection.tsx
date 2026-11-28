import { useState } from 'react'
import { Button, Card, Notice, Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { useAlunoHistorico } from '../hooks/useAlunoHistorico'
import type { StatusAula } from '../types'

const statusLabel: Record<StatusAula, string> = {
  AGENDADA: 'Agendada',
  DADA: 'Dada',
  FALTA: 'Falta',
  CANCELADA: 'Cancelada',
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export function AlunoHistoricoSection({ alunoId, refreshKey = 0 }: { alunoId: string; refreshKey?: number }) {
  const [page, setPage] = useState(0)
  const { data, isLoading, error, refetch } = useAlunoHistorico(alunoId, page, 20, refreshKey)

  if (isLoading) return <p className="text-sm text-[var(--muted)]">Carregando histórico...</p>
  if (error) {
    return (
      <Notice variant="error" live="polite" title="Erro ao carregar histórico">
        <p>Não foi possível carregar o histórico de aulas.</p>
        <div className="mt-3"><Button variant="secondary" onClick={refetch}>Tentar novamente</Button></div>
      </Notice>
    )
  }
  if (!data || data.content.length === 0) {
    return <Notice variant="info" title="Sem histórico">Este aluno ainda não possui aulas registradas.</Notice>
  }

  return (
    <Card title="Histórico de aulas" description={`${data.totalElements} aula(s) registrada(s).`}>
      <Table caption="Histórico de aulas do aluno">
        <TableHead>
          <TableRow>
            <Th>Início</Th>
            <Th>Fim</Th>
            <Th>Status</Th>
            <Th>Observações</Th>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.content.map((aula) => (
            <TableRow key={aula.id}>
              <Td>{formatDateTime(aula.inicioEm)}</Td>
              <Td>{formatDateTime(aula.fimEm)}</Td>
              <Td>{statusLabel[aula.status]}</Td>
              <Td>{aula.observacoes ?? '—'}</Td>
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
