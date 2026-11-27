import { expect, test } from '@playwright/test'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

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

function resumo(mes = '2026-05') {
  return {
    mes,
    totalRecebido: 200,
    distribuicaoVencimento: {
      pago: { quantidade: 1, valorTotal: 200 },
      pendente: { quantidade: 1, valorTotal: 150.5 },
      emAtraso: { quantidade: 0, valorTotal: 0 },
    },
    quantidadeCobrancasEmAtraso: 2,
  }
}

test.describe('B4 Financeiro', () => {
  test('consulta e registra baixa de cobrança', async ({ page }) => {
    let cobranca = { ...COBRANCA_PENDENTE }

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      const method = req.method()

      if (path === '/auth/me') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      }

      if (path === '/cobrancas/resumo' && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resumo(url.searchParams.get('mes') ?? '2026-05')) })
      }

      if (path === '/cobrancas' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [cobranca],
            page: 0,
            size: 20,
            totalElements: 1,
            totalPages: 1,
            first: true,
            last: true,
          }),
        })
      }

      if (path === `/cobrancas/${cobranca.id}/baixa` && method === 'POST') {
        const body = req.postDataJSON() as { recebidoEm: string; formaPagamento: string | null }
        cobranca = { ...cobranca, status: 'PAGO', situacao: 'PAGO', recebidoEm: body.recebidoEm, formaPagamento: body.formaPagamento }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cobranca) })
      }

      if (path === `/cobrancas/${cobranca.id}/cancelamento` && method === 'POST') {
        cobranca = { ...cobranca, status: 'CANCELADO', situacao: 'CANCELADO' }
        return route.fulfill({ status: 204 })
      }

      if (path === '/cobrancas/exportacao' && method === 'POST') {
        return route.fulfill({
          status: 200,
          contentType: 'text/csv; charset=utf-8',
          headers: { 'Content-Disposition': 'attachment; filename="cobrancas-2026-05.csv"' },
          body: 'id,valor\n33333333-3333-3333-3333-333333333333,150.50',
        })
      }

      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })

    await page.goto('/app/financeiro')
    await expect(page.getByRole('heading', { name: 'Financeiro', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Resumo mensal', level: 2 })).toBeVisible()
    await expect(page.getByText('Total recebido no mês')).toBeVisible()
    await expect(page.getByText('Cobranças em atraso (geral)')).toBeVisible()
    await expect(page.getByRole('cell', { name: 'R$ 150,50' })).toBeVisible()

    await page.getByRole('button', { name: `Baixar cobrança ${COBRANCA_PENDENTE.id}` }).click()
    await page.getByLabel('Data de recebimento').fill('2026-05-12')
    await page.getByLabel('Forma de pagamento (opcional)').fill('PIX')
    await page.getByRole('button', { name: 'Confirmar baixa' }).click()
    await expect(page.getByText('Baixa registrada com sucesso.')).toBeVisible()
  })

  test('cancela cobrança pendente por ID', async ({ page }) => {
    let cobranca = { ...COBRANCA_PENDENTE }

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      const method = req.method()

      if (path === '/auth/me') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      }
      if (path === '/cobrancas/resumo' && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resumo(url.searchParams.get('mes') ?? '2026-05')) })
      }
      if (path === '/cobrancas' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ content: [cobranca], page: 0, size: 20, totalElements: 1, totalPages: 1, first: true, last: true }),
        })
      }
      if (path === `/cobrancas/${cobranca.id}/cancelamento` && method === 'POST') {
        cobranca = { ...cobranca, status: 'CANCELADO', situacao: 'CANCELADO' }
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })

    await page.goto('/app/financeiro')
    await expect(page.getByRole('cell', { name: 'R$ 150,50' })).toBeVisible()
    await page.getByRole('button', { name: `Cancelar cobrança ${COBRANCA_PENDENTE.id}` }).click()
    await page.getByRole('button', { name: 'Confirmar cancelamento' }).click()
    await expect(page.getByText('Cobrança cancelada com sucesso.')).toBeVisible()
  })

  test('exporta CSV com senha', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      const method = req.method()
      if (path === '/auth/me') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      if (path === '/cobrancas/resumo' && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resumo(url.searchParams.get('mes') ?? '2026-05')) })
      }
      if (path === '/cobrancas' && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true }) })
      }
      if (path === '/cobrancas/exportacao' && method === 'POST') {
        return route.fulfill({ status: 200, contentType: 'text/csv; charset=utf-8', headers: { 'Content-Disposition': 'attachment; filename="cobrancas-2026-05.csv"' }, body: 'id,valor\n' })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })

    await page.goto('/app/financeiro')
    await page.getByRole('button', { name: 'Exportar CSV mensal' }).click()
    const exportForm = page.locator('form').filter({ has: page.getByLabel('Senha atual') })
    await exportForm.getByLabel('Mês de referência').fill('2026-05')
    await page.getByLabel('Senha atual').fill('senha-segura')
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar CSV', exact: true }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toContain('cobrancas-2026-05')
    await expect(page.getByText('Exportação concluída. Verifique o arquivo baixado.')).toBeVisible()
  })
})
