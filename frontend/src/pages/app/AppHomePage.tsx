import { Link } from 'react-router-dom'
import { Card } from '../../components/ui'

const quickLinks = [
  {
    to: '/agenda',
    title: 'Agenda',
    description: 'Consulte suas aulas, horários e indicadores da rotina.',
  },
  {
    to: '/app/alunos',
    title: 'Alunos',
    description: 'Cadastre, consulte e gerencie alunos, planos e histórico.',
  },
  {
    to: '/app/financeiro',
    title: 'Financeiro',
    description: 'Consulte cobranças, registre baixas, cancele pendências e exporte CSV mensal.',
  },
  {
    to: '/app/perfil',
    title: 'Perfil do professor',
    description: 'Revise e atualize seus dados cadastrais.',
  },
  {
    to: '/app/pagina-publica',
    title: 'Página pública',
    description: 'Edite, faça prévia local e publique sua página de divulgação.',
  },
  {
    to: '/app/conta',
    title: 'Conta',
    description: 'Exporte os dados da conta e consulte opções administrativas.',
  },
]

export function AppHomePage() {
  return (
    <div className="space-y-6">
      <Card
        title="Bem-vindo ao Compasso"
        description="Use os atalhos abaixo para acessar as principais áreas da sua conta."
      >
        <p className="text-sm text-[var(--muted)]">
          Esta página inicial oferece acesso rápido às jornadas do MVP, sem substituir as áreas
          específicas de Agenda, Alunos, Financeiro, Perfil, Página pública e Conta. Indicadores
          financeiros agregados (P28) permanecem bloqueados até contrato backend.
        </p>
      </Card>

      <section aria-label="Atalhos principais" className="grid gap-4 sm:grid-cols-2">
        {quickLinks.map((item) => (
          <article key={item.to} className="card p-5">
            <h2 className="text-lg font-semibold text-[var(--ink)]">{item.title}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{item.description}</p>
            <p className="mt-4">
              <Link className="font-bold text-[var(--link)] underline" to={item.to}>
                Acessar {item.title.toLowerCase()}
              </Link>
            </p>
          </article>
        ))}
      </section>
    </div>
  )
}
