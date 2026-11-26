import { Card, Notice } from '../../components/ui'

export function AppHomePage() {
  return (
    <Card title="Visão geral" description="Área inicial da conta do professor.">
      <Notice variant="info" title="Fase 1 — estrutura de rotas">
        Tela P10/entrada do app. O conteúdo inicial da Agenda será assumido pela Frente C; esta
        frente mantém o shell e a navegação global.
      </Notice>
    </Card>
  )
}
