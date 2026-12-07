import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

const PROFILE = {
  id: 'p1',
  nome: 'Maria Silva',
  razaoSocial: 'Maria ME',
  cnpj: '12345678000195',
  emailContato: 'c@e.test',
  telefoneContato: null,
  instagramUrl: null,
}

const PUBLIC_PROFILE = {
  id: 'pub1',
  slug: 'maria-silva',
  titulo: 'Aulas de Música',
  apresentacao: 'Aulas para todos os níveis.',
  whatsappNumero: '5511999990000',
  whatsappMensagem: 'Olá',
  mostrarValores: true,
  publicado: true,
  publicadoEm: null,
  emailContato: 'c@e.test',
  telefoneContato: null,
  instagramUrl: null,
  modalidades: [
    {
      id: 'm1',
      nome: 'Violão',
      descricao: 'Aulas individuais',
      valorReferencia: 120,
      formatosPublicos: ['PARTICULAR'],
      duracaoMinutos: 60,
      publicada: true,
    },
  ],
}

const PUBLIC_PAGE = {
  nome: 'Maria Silva',
  razaoSocial: 'Maria ME',
  cnpj: '12345678000195',
  titulo: 'Aulas de Música',
  apresentacao: 'Olá',
  mostrarValores: true,
  publicado: true,
  emailContato: null,
  telefoneContato: null,
  instagramUrl: null,
  whatsappNumero: '5511999990000',
  whatsappMensagem: 'Oi',
  modalidades: [
    {
      id: 'm1',
      nome: 'Violão',
      descricao: null,
      valorReferencia: 120,
      formatosPublicos: ['PARTICULAR'],
      duracaoMinutos: 60,
      publicada: true,
    },
  ],
}

const EMPTY_PAGE = {
  content: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
}

const RESUMO = {
  mes: '2026-12',
  totalRecebido: 0,
  distribuicaoVencimento: {
    pago: { quantidade: 0, valorTotal: 0 },
    pendente: { quantidade: 0, valorTotal: 0 },
    emAtraso: { quantidade: 0, valorTotal: 0 },
  },
  quantidadeCobrancasEmAtraso: 0,
}

const INDICADORES = { totalVisitas: 0, totalCliques: 0, taxaConversao: 0 }

const COBRANCA_PENDENTE = {
  id: '33333333-3333-3333-3333-333333333333',
  alunoId: '11111111-1111-1111-1111-111111111111',
  planoId: '22222222-2222-2222-2222-222222222222',
  aulaId: null,
  valor: 150.5,
  periodoInicio: '2026-05-01',
  periodoFim: '2026-05-31',
  vencimentoEm: '2026-05-10',
  status: 'PENDENTE',
  situacao: 'EM_ATRASO',
  recebidoEm: null,
  formaPagamento: null,
}

async function mockApi(page: Page, authenticated: boolean) {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname.replace('/api/v1', '')
    const method = req.method()
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

    if (path === '/auth/me') {
      if (!authenticated) {
        return json({ type: 'about:blank', title: 'Não autenticado', status: 401 }, 401)
      }
      return json(USER)
    }
    if (path === '/professor') return json(PROFILE)
    if (path === '/professor/modalidades') return json([])
    if (path === '/professor/pagina-publica') return json(PUBLIC_PROFILE)
    if (path === '/publico/perfil') return json(PUBLIC_PROFILE)
    if (path === '/publico/indicadores') return json(INDICADORES)
    if (path === '/publico/maria-silva') return json(PUBLIC_PAGE)
    if (path.startsWith('/publico/maria-silva/eventos')) {
      return route.fulfill({ status: 204 })
    }
    if (path === '/cobrancas/resumo') return json(RESUMO)
    if (path === '/aulas/existencia') return json({ existe: true })
    if (method === 'GET') return json(EMPTY_PAGE)
    return route.fulfill({ status: 204 })
  })
}

async function violacoes(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()

  return results.violations.map(
    (v) =>
      `${v.id} [${v.impact}] ${v.help} :: ${v.nodes
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  )
}

function semViolacoes(atuais: string[], contexto: string) {
  expect(atuais, `Violações em ${contexto}`).toEqual([])
}

const ROUTES: Array<{ name: string; path: string; authenticated: boolean }> = [
  { name: 'login', path: '/login', authenticated: false },
  { name: 'termos', path: '/termos', authenticated: false },
  { name: 'politica-privacidade', path: '/politica-privacidade', authenticated: false },
  { name: 'app-inicio', path: '/app', authenticated: true },
  { name: 'agenda', path: '/app/agenda', authenticated: true },
  { name: 'alunos', path: '/app/alunos', authenticated: true },
  { name: 'modalidades', path: '/app/aulas/modalidades', authenticated: true },
  { name: 'financeiro', path: '/app/financeiro', authenticated: true },
  { name: 'pagina-publica-editor', path: '/app/pagina-publica', authenticated: true },
  { name: 'conta', path: '/app/conta', authenticated: true },
  { name: 'pagina-publica-slug', path: '/p/maria-silva', authenticated: false },
]

const THEMES = ['claro', 'escuro'] as const

for (const theme of THEMES) {
  test.describe(`acessibilidade (${theme})`, () => {
    for (const route of ROUTES) {
      test(`${route.name}`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
          window.localStorage.setItem('compasso-theme', selectedTheme)
        }, theme)
        await mockApi(page, route.authenticated)
        await page.goto(route.path)
        await page.waitForLoadState('domcontentloaded')
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

        semViolacoes(await violacoes(page), `${theme}/${route.name} (${route.path})`)

        // Proxy automatizável de leitor de tela: estrutura semântica navegável.
        const main = page.locator('main#conteudo-principal')
        await expect(main).toHaveCount(1)
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
        await expect(main).not.toBeEmpty()
        expect((await main.innerText()).trim().length).toBeGreaterThan(20)
      })
    }
  })
}

test.describe('acessibilidade de estados interativos', () => {
  test('login: formulário com erros de validação', async ({ page }) => {
    await mockApi(page, false)
    await page.goto('/login')
    await page.getByRole('button', { name: 'Entrar' }).click()

    await expect(page.getByText('Informe o e-mail.')).toBeVisible()
    await expect(page.getByText('Informe a senha.')).toBeVisible()
    await expect(page.getByLabel('E-mail')).toHaveAttribute('aria-invalid', 'true')

    semViolacoes(await violacoes(page), 'login com erros de validação')
  })

  test('agenda: painel de criação aberto, erros de validação, foco e Escape', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await mockApi(page, true)
    await page.goto('/app/agenda')

    const gatilho = page.getByRole('button', { name: 'Nova aula' })
    await gatilho.focus()
    await gatilho.click()

    await expect(page.getByRole('heading', { name: 'Criar aula ou série semanal' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Fechar', exact: true })).toBeFocused()
    semViolacoes(await violacoes(page), 'agenda com painel de criação aberto')

    await page.getByRole('button', { name: 'Gerar prévia' }).click()
    await expect(page.getByText('Selecione um aluno ativo.')).toBeVisible()
    await expect(page.getByText('Selecione uma contratação ativa.')).toBeVisible()
    semViolacoes(await violacoes(page), 'agenda com erros de validação no painel')

    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: 'Criar aula ou série semanal' })).toBeHidden()
    await expect(gatilho).toBeFocused()
  })

  test('financeiro: modal de baixa e de cancelamento com axe, Escape e foco', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      const method = req.method()
      const json = (body: unknown, status = 200) =>
        route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

      if (path === '/auth/me') return json(USER)
      if (path === '/cobrancas/resumo') return json(RESUMO)
      if (path === '/cobrancas' && method === 'GET') {
        return json({ ...EMPTY_PAGE, content: [COBRANCA_PENDENTE], totalElements: 1, totalPages: 1 })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })

    await page.goto('/app/financeiro')
    const baixar = page.getByRole('button', { name: /Baixar cobrança/ })
    await expect(baixar).toBeVisible()
    await baixar.click()

    const dialogoBaixa = page.getByRole('dialog', { name: 'Registrar baixa da cobrança' })
    await expect(dialogoBaixa).toBeVisible()
    await expect(page.getByLabel('Data de recebimento')).toBeFocused()
    semViolacoes(await violacoes(page), 'financeiro com modal de baixa aberto')

    await page.keyboard.press('Escape')
    await expect(dialogoBaixa).toBeHidden()
    await expect(baixar).toBeFocused()

    const cancelar = page.getByRole('button', { name: /Cancelar cobrança/ })
    await cancelar.focus()
    await cancelar.click()

    const dialogoCancelamento = page.getByRole('alertdialog')
    await expect(dialogoCancelamento).toBeVisible()
    semViolacoes(await violacoes(page), 'financeiro com alertdialog de cancelamento aberto')

    await page.keyboard.press('Escape')
    await expect(dialogoCancelamento).toBeHidden()
    await expect(cancelar).toBeFocused()
  })

  test('menu mobile: abertura, foco, axe e Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await mockApi(page, true)
    await page.goto('/app')

    const abrir = page.getByRole('button', { name: 'Menu' })
    await abrir.click()

    const fechar = page.getByRole('button', { name: 'Fechar menu', exact: true })
    await expect(fechar).toBeFocused()
    await expect(page.locator('nav[aria-label="Seções administrativas"]')).toBeVisible()
    semViolacoes(await violacoes(page), 'menu mobile aberto')

    await page.keyboard.press('Escape')
    await expect(fechar).toBeHidden()
    await expect(abrir).toBeFocused()
  })

  test('verificação de e-mail: estado de carregamento e conclusão', async ({ page }) => {
    await mockApi(page, false)

    let liberar!: () => void
    const aguardandoResposta = new Promise<void>((resolve) => {
      liberar = resolve
    })
    await page.route('**/api/v1/auth/verify-email**', async (route) => {
      await aguardandoResposta
      await route.fulfill({ status: 204 })
    })

    await page.goto('/verificar-email?token=abc123')
    await expect(page.getByText('Validando o link de verificação...')).toBeVisible()
    semViolacoes(await violacoes(page), 'verificação de e-mail em carregamento')

    liberar()
    await expect(page.getByText('E-mail confirmado')).toBeVisible()
    await expect(page.getByText('Validando o link de verificação...')).toBeHidden()
    semViolacoes(await violacoes(page), 'verificação de e-mail concluída')
  })
})
