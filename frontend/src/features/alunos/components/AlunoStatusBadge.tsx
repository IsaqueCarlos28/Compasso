import { Badge } from '../../../components/ui'

interface AlunoStatusBadgeProps {
  ativo: boolean
  anonimizado?: boolean
}

export function AlunoStatusBadge({ ativo, anonimizado = false }: AlunoStatusBadgeProps) {
  if (anonimizado) {
    return <Badge variant="warning">Anonimizado</Badge>
  }
  return (
    <Badge variant={ativo ? 'success' : 'neutral'}>{ativo ? 'Ativo' : 'Inativo'}</Badge>
  )
}
