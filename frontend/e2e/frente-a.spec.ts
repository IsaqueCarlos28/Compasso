import { expect, test } from '@playwright/test'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

test.describe('Frente A E2E (mocks locais)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/problem+json',
        body: JSON.stringify({ title: 'Unhandled mock', status: 500, detail: route.request().url() }),
      })
    })
  })

  test('login sucesso redireciona para /app e logout volta para /login', async ({ page }) => {
    let loggedIn = false
    await page.unroute('**/api/v1/**')
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      const method = req.method()
      if (url.endsWith('/auth/me')) {
        return route.fulfill({ status: loggedIn ? 200 : 401, contentType: 'application/json', body: loggedIn ? JSON.stringify(USER) : '{}' })
      }
      if (url.endsWith('/auth/login') && method === 'POST') {
        loggedIn = true
        return route.fulfill({ status: 204 })
      }
      if (url.endsWith('/auth/logout') && method === 'POST') {
        loggedIn = false
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })

    await page.goto('/login')
    await page.getByLabel('E-mail').fill('professor@exemplo.test')
    await page.getByLabel('Senha').fill('SenhaCorreta1')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/app$/)
    await expect(page.getByRole('heading', { name: 'Início', level: 1 })).toBeVisible()
    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('cadastro mostra sucesso e estados de erro', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    let mode: 'ok' | '409' | '429' = '409'
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{}' })
      if (url.endsWith('/auth/register') && req.method() === 'POST') {
        if (mode === '409') return route.fulfill({ status: 409, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Conflict', status: 409, detail: 'já existe' }) })
        if (mode === '429') return route.fulfill({ status: 429, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Too Many', status: 429 }) })
        return route.fulfill({ status: 201, contentType: 'application/json', body: '{}' })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })

    await page.goto('/cadastro')
    await page.getByLabel('Nome', { exact: true }).fill('Maria Silva')
    await page.getByLabel('Razão social').fill('Maria Silva Aulas ME')
    await page.getByLabel('CNPJ').fill('12345678000195')
    await page.getByLabel('E-mail', { exact: true }).fill('maria@exemplo.test')
    await page.getByLabel(/^Senha$/).fill('SenhaSegura1')
    await page.getByLabel('Confirmar senha').fill('SenhaSegura1')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText(/já existe uma conta|Não foi possível concluir/i)).toBeVisible()

    mode = 'ok'
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText(/Cadastro recebido/i)).toBeVisible()
  })

  test('verificação de e-mail por token e reenvio', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      if (url.includes('/auth/verify-email') && req.method() === 'POST') return route.fulfill({ status: 204 })
      if (url.endsWith('/auth/verification/resend') && req.method() === 'POST') return route.fulfill({ status: 204 })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/verificar-email?token=abc123')
    await expect(page.getByText(/E-mail confirmado/i)).toBeVisible()
    await page.goto('/verificar-email')
    await page.getByLabel('E-mail', { exact: true }).fill('professor@exemplo.test')
    await page.getByRole('button', { name: /Reenviar e-mail/i }).click()
    await expect(page.getByText(/Se o endereço informado estiver cadastrado|Se a conta existir/i)).toBeVisible()
  })

  test('recuperação e redefinição de senha', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      if (url.endsWith('/auth/password-recovery') && req.method() === 'POST') return route.fulfill({ status: 204 })
      if (url.endsWith('/auth/password-recovery/confirm') && req.method() === 'POST') return route.fulfill({ status: 204 })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/recuperar-senha')
    await page.getByLabel('E-mail').fill('professor@exemplo.test')
    await page.getByRole('button', { name: /Enviar instruções/i }).click()
    await expect(page.getByText(/Se o endereço informado estiver cadastrado|Se a conta existir/i)).toBeVisible()

    await page.goto('/redefinir-senha?token=token123')
    await page.getByLabel('Nova senha', { exact: true }).fill('NovaSenha1')
    await page.getByLabel('Confirmar nova senha').fill('NovaSenha1')
    await page.getByRole('button', { name: /Redefinir senha/i }).click()
    await expect(page.getByText(/Senha redefinida/i)).toBeVisible()
  })

  test('aceite legal obrigatório redireciona e registra aceite', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    let accepted = false
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      const method = req.method()
      if (url.endsWith('/auth/me')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...USER, termosAceitos: accepted }) })
      }
      if (url.endsWith('/legal/acceptances') && method === 'POST') {
        accepted = true
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/app/meus-dados')
    await expect(page).toHaveURL(/\/app\/aceite-legal$/)
    await page.getByLabel(/Li e aceito os Termos de Uso e a Política de Privacidade vigentes/i).check()
    await page.getByRole('button', { name: /Aceitar e continuar/i }).click()
    await expect(page).toHaveURL(/\/app\/meus-dados$/)
  })

  test('sessão expirada simulada em ação protegida mostra erro e redireciona', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    let authenticated = true
    const unauthorized = { title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) {
        return route.fulfill({
          status: authenticated ? 200 : 401,
          contentType: authenticated ? 'application/json' : 'application/problem+json',
          body: JSON.stringify(authenticated ? USER : unauthorized),
        })
      }
      if (url.endsWith('/professor') && req.method() === 'GET') {
        if (!authenticated) {
          return route.fulfill({ status: 401, contentType: 'application/problem+json', body: JSON.stringify(unauthorized) })
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 'p1', nome: 'Maria', razaoSocial: 'Maria ME', cnpj: '12345678000195', emailContato: null, telefoneContato: null, instagramUrl: null }),
        })
      }
      if (url.endsWith('/professor') && req.method() === 'PATCH') {
        authenticated = false
        return route.fulfill({ status: 401, contentType: 'application/problem+json', body: JSON.stringify(unauthorized) })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Not Found', status: 404 }) })
    })
    await page.goto('/app/perfil')
    await expect(page.getByLabel(/^Nome$/)).toHaveValue('Maria')
    await page.getByLabel(/^Nome$/).fill('Maria 2')
    await page.getByRole('button', { name: /Salvar alterações/i }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('perfil carrega, valida e salva', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    const profile = { id: 'p1', nome: 'Maria Silva', razaoSocial: 'Maria ME', cnpj: '12345678000195', emailContato: 'c@e.test', telefoneContato: null, instagramUrl: null }
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      if (url.endsWith('/professor') && req.method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) })
      if (url.endsWith('/professor') && req.method() === 'PATCH') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...profile, ...body }) })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/app/perfil')
    await expect(page.getByLabel(/^Nome$/)).toHaveValue('Maria Silva')
    await page.getByLabel(/^Nome$/).fill('')
    await page.getByRole('button', { name: /Salvar alterações/i }).click()
    await expect(page.getByText(/Informe o nome/i)).toBeVisible()
    await page.getByLabel(/^Nome$/).fill('Maria Souza')
    await page.getByRole('button', { name: /Salvar alterações/i }).click()
    await expect(page.getByText(/Dados cadastrais atualizados/i)).toBeVisible()
  })

  test('página pública: editor prévia local e publicação simulada', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    const profile = { id: 'p1', nome: 'Maria Silva', razaoSocial: 'Maria ME', cnpj: '12345678000195', emailContato: 'c@e.test', telefoneContato: null, instagramUrl: null }
    const pub = {
      id: 'pub1', slug: 'maria-silva', titulo: 'Aulas', apresentacao: 'Oi', whatsappNumero: '5511999990000', whatsappMensagem: 'Olá', mostrarValores: true, publicado: true, publicadoEm: null,
      emailContato: 'c@e.test', telefoneContato: null, instagramUrl: null,
      modalidades: [{ id: 'm1', nome: 'Violão', descricao: 'desc', valorReferencia: 120, formatosPublicos: ['PARTICULAR'], duracaoMinutos: 60, publicada: true }],
    }
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      const method = req.method()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      if (url.endsWith('/professor')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(profile) })
      if (url.endsWith('/publico/perfil') && method === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pub) })
      if (url.endsWith('/publico/perfil/publicacao') && method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...pub, ...body }) })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/app/pagina-publica')
    await expect(page.getByLabel(/^Slug público$/i)).toHaveValue('maria-silva')
    await expect(page.getByText(/\/p\/maria-silva/)).toBeVisible()
    await page.getByRole('button', { name: /Pré-visualizar/i }).click()
    await expect(page.getByRole('heading', { name: /Prévia da página pública/i })).toBeVisible()
    await expect(page.getByText(/não publica nada automaticamente/i)).toBeVisible()
    await page.getByRole('button', { name: /^Publicar$/i }).click()
    await expect(page.getByText(/publicada com sucesso/i)).toBeVisible()
  })

  test('página pública por slug renderiza, registra visita e CTA WhatsApp', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    const events: string[] = []
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      const method = req.method()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      if (url.includes('/publico/maria-silva/eventos') && method === 'POST') { events.push('event'); return route.fulfill({ status: 204 }) }
      if (url.endsWith('/publico/maria-silva') && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
          nome: 'Maria Silva', razaoSocial: 'Maria ME', cnpj: '12345678000195', titulo: 'Aulas de Música', apresentacao: 'Olá', mostrarValores: true, publicado: true,
          emailContato: null, telefoneContato: null, instagramUrl: null, whatsappNumero: '5511999990000', whatsappMensagem: 'Oi',
          modalidades: [{ id: 'm1', nome: 'Violão', formatosPublicos: ['PARTICULAR'], descricao: null, valorReferencia: 120, duracaoMinutos: 60, publicada: true }],
        }) })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/p/maria-silva')
    await expect(page.getByRole('heading', { name: 'Aulas de Música' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Falar no WhatsApp/i })).toHaveAttribute('href', /wa\.me\/5511999990000/)
    await expect.poll(() => events.length).toBeGreaterThan(0)
  })

  test('exportação de dados exige senha e faz download', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      if (url.includes('/account/exportacao') && req.method() === 'POST') {
        return route.fulfill({ status: 200, contentType: 'text/csv; charset=utf-8', headers: { 'Content-Disposition': 'attachment; filename="compasso-exportacao-conta-20261126.csv"' }, body: 'tipoRegistro,id\nPROFESSOR_CONTA,1' })
      }
      if (url.includes('/account/encerramento')) {
        return route.fulfill({ status: 500, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Unexpected', status: 500 }) })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Not Found', status: 404 }) })
    })
    await page.goto('/app/conta')
    await expect(page.getByRole('heading', { name: /Exportação de dados da conta/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Encerramento de conta/i })).toBeVisible()
    await page.getByLabel('Senha atual').first().fill('SenhaCorreta1')
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: /^Exportar dados$/i }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toContain('compasso-exportacao-conta')
    await expect(page.getByText(/Exportação concluída/i)).toBeVisible()
  })

  test('encerramento de conta valida contrato, encerra sessão e protege rota após encerramento', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    let loggedIn = true
    let encerramentoBody: unknown = null
    const unauthorized = { title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      const method = req.method()
      if (url.endsWith('/auth/me')) {
        return route.fulfill({
          status: loggedIn ? 200 : 401,
          contentType: loggedIn ? 'application/json' : 'application/problem+json',
          body: JSON.stringify(loggedIn ? USER : unauthorized),
        })
      }
      if (url.includes('/account/encerramento') && method === 'POST') {
        encerramentoBody = req.postDataJSON()
        if (encerramentoBody && (encerramentoBody as { senha?: string }).senha === 'SenhaErrada1') {
          return route.fulfill({ status: 403, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Forbidden', status: 403, code: 'FORBIDDEN', detail: 'Senha inválida.' }) })
        }
        loggedIn = false
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Not Found', status: 404 }) })
    })

    await page.goto('/app/conta')
    await expect(page.getByRole('heading', { name: /Encerramento de conta/i })).toBeVisible()
    const encerrarButton = page.getByRole('button', { name: /^Encerrar conta$/i })
    await expect(encerrarButton).toBeDisabled()

    await page.getByLabel('Senha atual').nth(1).fill('SenhaErrada1')
    await page.getByRole('checkbox', { name: /irreversível/i }).check()
    await expect(encerrarButton).toBeEnabled()
    await encerrarButton.click()
    await expect(page.getByText(/Senha inválida/i)).toBeVisible()
    expect(encerramentoBody).toEqual({ senha: 'SenhaErrada1', confirmar: true })

    await page.getByLabel('Senha atual').nth(1).fill('SenhaCorreta1')
    await encerrarButton.click()

    await expect(page.getByText(/Conta encerrada/i)).toBeVisible()
    await page.getByRole('button', { name: /Ir para a tela inicial/i }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/app/conta')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('rota protegida sem sessão redireciona para login com redirect', async ({ page }) => {
    await page.unroute('**/api/v1/**')
    const unauthorized = { title: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' }
    let loggedIn = false
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = req.url()
      if (url.endsWith('/auth/me')) {
        return route.fulfill({
          status: loggedIn ? 200 : 401,
          contentType: loggedIn ? 'application/json' : 'application/problem+json',
          body: JSON.stringify(loggedIn ? USER : unauthorized),
        })
      }
      if (url.endsWith('/auth/login') && req.method() === 'POST') {
        loggedIn = true
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: JSON.stringify({ title: 'Not Found', status: 404 }) })
    })
    await page.goto('/app/conta')
    await expect(page).toHaveURL(/\/login$/)
    await page.getByLabel('E-mail').fill('professor@exemplo.test')
    await page.getByLabel('Senha').fill('SenhaCorreta1')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page).toHaveURL(/\/app\/conta$/)
  })
})
