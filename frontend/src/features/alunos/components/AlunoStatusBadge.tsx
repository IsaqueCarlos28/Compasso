import { Badge } from '../../../components/ui'

interface AlunoStatusBadgeProps {
  ativo: boolean
}

export function AlunoStatusBadge({ ativo }: AlunoStatusBadgeProps) {
  return (
    <Badge variant={ativo ? 'success' : 'neutral'}>{ativo ? 'Ativo' : 'Inativo'}</Badge>
  )
}
