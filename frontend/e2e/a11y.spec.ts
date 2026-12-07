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
    if (method === 'GET') return json(EMPTY_PAGE)
    return route.fulfill({ status: 204 })
  })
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
        await page.waitForTimeout(500)

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        const violations = results.violations.map(
          (v) =>
            `${v.id} [${v.impact}] ${v.help} :: ${v.nodes
              .map((n) => n.target.join(' '))
              .join(' | ')}`,
        )
        expect(violations, `Violações em ${theme}/${route.name} (${route.path})`).toEqual([])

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
