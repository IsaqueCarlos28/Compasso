import { Link } from 'react-router-dom'
import { Card } from '../components/ui'

export function NotFoundPage() {
  return (
    <Card title="Página não encontrada" description="A página solicitada não existe.">
      <p className="text-sm text-[var(--muted)]">
        Verifique o endereço ou volte para a{' '}
        <Link className="font-bold text-[var(--link)] underline" to="/">
          página inicial
        </Link>
        .
      </p>
    </Card>
  )
}
