import { Link } from 'react-router-dom'
import { Table, TableBody, TableHead, TableRow, Td, Th } from '../../../components/ui'
import { isAlunoAnonimizado } from '../utils/aluno'
import type { AlunoApi } from '../types'
import { AlunoStatusBadge } from './AlunoStatusBadge'

interface AlunoTableProps {
  alunos: AlunoApi[]
}

export function AlunoTable({ alunos }: AlunoTableProps) {
  return (
    <Table caption="Lista de alunos">
      <TableHead>
        <TableRow>
          <Th>Nome</Th>
          <Th>Telefone</Th>
          <Th>E-mail</Th>
          <Th>Situação</Th>
          <Th>Ações</Th>
        </TableRow>
      </TableHead>
      <TableBody>
        {alunos.map((aluno) => (
          <TableRow key={aluno.id}>
            <Td>{aluno.nome}</Td>
            <Td>{aluno.telefone ?? '—'}</Td>
            <Td>{aluno.email ?? '—'}</Td>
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
