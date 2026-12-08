import { Button, Card, Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { useCobrancasPrevistasAluno } from '../hooks/useCobrancasPrevistasAluno'

function formatDate(value: string): string {
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Próximas cobranças mensais previstas. Ainda não existem como cobrança: não dá para registrar pagamento nem cancelar. */
export function AlunoCobrancasPrevistasCard({ alunoId }: { alunoId: string }) {
  const { grupos, isLoading, error, refetch } = useCobrancasPrevistasAluno(alunoId)

  if (isLoading) return <p className="text-sm text-[var(--muted)]">Carregando cobranças previstas...</p>
  if (error) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-[var(--muted)]">Não foi possível carregar as cobranças previstas.</p>
        <Button variant="secondary" onClick={refetch}>Recarregar cobranças previstas</Button>
      </div>
    )
  }
  const comPrevistas = (grupos ?? []).filter((g) => g.previstas.length > 0)
  if (comPrevistas.length === 0) return null

  return (
    <div className="space-y-3">
      {comPrevistas.map((grupo) => (
        <Card
          key={grupo.plano.id}
          title={grupo.modalidadeNome ? `Cobranças previstas — ${grupo.modalidadeNome}` : 'Cobranças previstas'}
          description="Estas cobranças ainda não foram geradas. Quando forem, aparecem na lista de cobranças."
        >
          <Table caption={grupo.modalidadeNome ? `Cobranças previstas de ${grupo.modalidadeNome}` : 'Cobranças previstas'}>
            <TableHead>
              <TableRow>
                <Th>Período</Th>
                <Th>Vencimento</Th>
                <Th>Valor</Th>
              </TableRow>
            </TableHead>
            <TableBody>
              {grupo.previstas.map((p) => (
                <TableRow key={p.periodoInicio}>
                  <Td>{formatDate(p.periodoInicio)} a {formatDate(p.periodoFim)}</Td>
                  <Td>{formatDate(p.vencimentoEm)}</Td>
                  <Td>{formatCurrency(p.valor)}</Td>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ))}
    </div>
  )
}
