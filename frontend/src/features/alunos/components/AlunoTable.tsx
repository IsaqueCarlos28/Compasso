import { Link } from 'react-router-dom'
import { Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { isAlunoAnonimizado } from '../utils/aluno'
import type { AlunoListItemApi } from '../types'
import { AlunoStatusBadge } from './AlunoStatusBadge'

interface AlunoTableProps {
  alunos: AlunoListItemApi[]
}

function resumoPlanos(aluno: AlunoListItemApi): string {
  const planos = aluno.planosResumo ?? []
  if (planos.length === 0) return 'Sem contratação'
  const ativas = planos.filter((p) => p.status === 'ATIVO')
  if (ativas.length === 0) return `${planos.length} encerrada(s)`
  const nomes = ativas.slice(0, 2).map((p) => p.modalidadeNome)
  const resto = ativas.length - nomes.length
  return resto > 0 ? `${nomes.join(', ')} +${resto}` : nomes.join(', ')
}

function resumoPendencias(aluno: AlunoListItemApi): string {
  const p = aluno.pendenciasResumo
  if (!p) return '-'
  if (p.qtdEmAtraso === 0 && p.qtdPendentes === 0) return 'Em dia'
  const parts: string[] = []
  if (p.qtdEmAtraso > 0) parts.push(`${p.qtdEmAtraso} em atraso`)
  if (p.qtdPendentes > 0) parts.push(`${p.qtdPendentes} a vencer`)
  return parts.join(' • ')
}

export function AlunoTable({ alunos }: AlunoTableProps) {
  return (
    <Table caption="Lista de alunos">
      <TableHead>
        <TableRow>
          <Th>Nome</Th>
          <Th>Telefone</Th>
          <Th>Contratações</Th>
          <Th>Pendências</Th>
          <Th>Situação</Th>
          <Th>Ações</Th>
        </TableRow>
      </TableHead>
      <TableBody>
        {alunos.map((aluno) => (
          <TableRow key={aluno.id}>
            <Td>{aluno.nome}</Td>
            <Td>{aluno.telefone ?? '-'}</Td>
            <Td>{resumoPlanos(aluno)}</Td>
            <Td>
              <span className={aluno.pendenciasResumo?.qtdEmAtraso > 0 ? 'font-semibold text-[var(--danger,#b91c1c)]' : ''}>
                {resumoPendencias(aluno)}
              </span>
            </Td>
            <Td>
              <AlunoStatusBadge ativo={aluno.ativo} anonimizado={isAlunoAnonimizado(aluno)} />
            </Td>
            <Td>
              <Link className="font-bold text-[var(--link)] underline" to={`/app/alunos/${aluno.id}`}>
                Ver ficha
              </Link>
            </Td>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
