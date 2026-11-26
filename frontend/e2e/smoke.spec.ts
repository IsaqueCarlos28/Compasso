import { expect, test } from '@playwright/test'

const CURRENT_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

test('redirects root to login', async ({ page }) => {
  await page.route('**/api/v1/auth/me', async (route) => {
    await route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{}' })
  })

  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: /entrar/i })).toBeVisible()
})

test('renders app shell and toggles theme', async ({ page }) => {
  await page.route('**/api/v1/auth/me', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CURRENT_USER) })
  })

  await page.goto('/app')

  await expect(page.getByRole('heading', { name: /visão geral/i, level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: /ativar tema escuro/i })).toBeVisible()

  await page.getByRole('button', { name: /ativar tema escuro/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
})
