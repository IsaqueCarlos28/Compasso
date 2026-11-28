import { expect, test } from '@playwright/test'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

test.describe('UI-R1 correções homologação', () => {
  test('UI-R1-01/02: login tem h1 e skip link funcional', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Entrar', level: 1 })).toBeVisible()
    const skip = page.getByRole('link', { name: 'Pular para o conteúdo' })
    await skip.focus()
    await expect(skip).toBeVisible()
    await skip.press('Enter')
    await expect(page.locator('#conteudo-principal')).toBeFocused()
  })

  test('UI-R1-03: login vazio não dispara requisição e mostra erros', async ({ page }) => {
    const requests: string[] = []
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url()
      requests.push(`${route.request().method()} ${url}`)
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      if (url.endsWith('/auth/login')) return route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{}' })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/login')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByText('Informe o e-mail.')).toBeVisible()
    await expect(page.getByText('Informe a senha.')).toBeVisible()
    expect(requests.filter((r) => r.includes('/auth/login'))).toHaveLength(0)
  })

  test('UI-R1-04: verificação com token mostra progresso e conclui', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      if (url.includes('/auth/verify-email')) {
        await new Promise((r) => setTimeout(r, 300))
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/verificar-email?token=abc123')
    await expect(page.getByText('Validando o link de verificação...')).toBeVisible()
    await expect(page.getByText('E-mail confirmado')).toBeVisible()
    await expect(page.getByText('Validando o link de verificação...')).not.toBeVisible()
  })

  test('UI-R1-05: 404 interna mostra cabeçalho correto e rota válida mantém título', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/app/rota-inexistente')
    await expect(page.getByRole('heading', { name: 'Página não encontrada', level: 1 })).toBeVisible()

    await page.goto('/app/perfil')
    await expect(page.getByRole('heading', { name: 'Perfil do professor', level: 1 })).toBeVisible()
  })

  test('UI-R1-06: cadastro não exibe RF35', async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url()
      if (url.endsWith('/auth/me')) return route.fulfill({ status: 401, body: '{}' })
      return route.fulfill({ status: 404, body: '{}' })
    })
    await page.goto('/cadastro')
    await expect(page.getByRole('heading', { name: 'Criar conta', level: 1 })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('RF35')
    await expect(page.getByText(/aceite formal será registrado no primeiro acesso/i)).toBeVisible()
  })
})
