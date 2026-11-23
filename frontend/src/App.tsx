import { useState } from 'react'
import { AdminLayout, type AdminNavItem } from './components/layout/AdminLayout'
import { Badge, Button, Card, Input, Notice, Table, TableBody, TableHead, TableRow, Td, Th } from './components/ui'

const NAV_ITEMS: AdminNavItem[] = [
  { id: 'visao-geral', label: 'Visão geral' },
  { id: 'alunos', label: 'Alunos (demonstração)' },
  { id: 'agenda', label: 'Agenda (demonstração)' },
  { id: 'financeiro', label: 'Financeiro (demonstração)' },
  { id: 'configuracoes', label: 'Configurações (demonstração)' },
]

const DEMO_ROWS = [
  { nome: 'Exemplo A', status: 'Em dia', tipo: 'success' as const, detalhe: 'Dado fictício' },
  { nome: 'Exemplo B', status: 'Pendente', tipo: 'warning' as const, detalhe: 'Dado fictício' },
  { nome: 'Exemplo C', status: 'Atrasado', tipo: 'error' as const, detalhe: 'Dado fictício' },
]

function App() {
  const [activeItem, setActiveItem] = useState('visao-geral')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('nome@exemplo.com')

  return (
    <AdminLayout
      title="Fundação visual do Compasso"
      subtitle="Base de estilos, temas e componentes compartilhados para as próximas fases."
      navItems={NAV_ITEMS}
      activeItemId={activeItem}
      onNavigate={setActiveItem}
    >
      <Notice variant="info" title="Escopo desta fase">
        Esta tela é uma composição de demonstração da fundação visual. Ela não representa fluxos
        funcionais, rotas definitivas ou integração com o backend.
      </Notice>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card
          title="Botões"
          description="Variantes visuais para ações primárias, secundárias, discretas e destrutivas."
        >
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primário</Button>
            <Button variant="secondary">Secundário</Button>
            <Button variant="ghost">Discreto</Button>
            <Button variant="danger">Destrutivo</Button>
            <Button variant="primary" disabled>
              Desabilitado
            </Button>
            <Button variant="secondary" loading>
              Carregando
            </Button>
          </div>
        </Card>

        <Card
          title="Badges e avisos"
          description="Estados visuais com texto e cor, sem depender apenas de cor."
        >
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">Neutro</Badge>
            <Badge variant="success">Sucesso</Badge>
            <Badge variant="warning">Alerta</Badge>
            <Badge variant="error">Erro</Badge>
            <Badge variant="info">Informação</Badge>
          </div>
          <div className="mt-4 space-y-3">
            <Notice variant="success" title="Sucesso">
              Operação de exemplo concluída.
            </Notice>
            <Notice variant="warning" title="Atenção">
              Verifique os dados antes de continuar.
            </Notice>
          </div>
        </Card>
      </section>

      <Card
        title="Campos de formulário"
        description="Campos com label, texto auxiliar, erro e estado desabilitado."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Nome"
            placeholder="Digite um nome"
            value={name}
            onChange={(event) => setName(event.target.value)}
            helpText="Exemplo de texto auxiliar."
          />
          <Input
            label="E-mail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error="Exemplo de mensagem de erro."
          />
          <Input
            label="Campo desabilitado"
            value="Indisponível nesta demonstração"
            disabled
            readOnly
          />
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
            <p className="font-bold text-[var(--ink)]">Estado atual</p>
            <p className="mt-1">Seção selecionada: {NAV_ITEMS.find((item) => item.id === activeItem)?.label}</p>
            <p className="mt-1">Nenhum dado é enviado ao backend nesta fase.</p>
          </div>
        </div>
      </Card>

      <Card
        title="Tabela"
        description="Estrutura visual responsiva com cabeçalho, linhas e estados semânticos."
      >
        <Table caption="Tabela de demonstração da fundação visual">
          <TableHead>
            <TableRow>
              <Th>Nome</Th>
              <Th>Status</Th>
              <Th>Observação</Th>
            </TableRow>
          </TableHead>
          <TableBody>
            {DEMO_ROWS.map((row) => (
              <TableRow key={row.nome}>
                <Td>{row.nome}</Td>
                <Td>
                  <Badge variant={row.tipo}>{row.status}</Badge>
                </Td>
                <Td>{row.detalhe}</Td>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </AdminLayout>
  )
}

export default App
