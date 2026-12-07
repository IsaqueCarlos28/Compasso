import { expect, test } from '@playwright/test'

const NAV = 'nav[aria-label="Seções administrativas"]'
const CURRENT_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

test.describe('AdminLayout responsive and keyboard navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      if (path === '/auth/me') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(CURRENT_USER),
        })
      }
      if (path === '/cobrancas' && req.method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [],
            page: 0,
            size: 20,
            totalElements: 0,
            totalPages: 0,
            first: true,
            last: true,
          }),
        })
      }
      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })
  })

  test('desktop hides mobile controls and keeps sidebar accessible on scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/app')

    const menuButton = page.getByRole('button', { name: 'Menu' })
    const closeButton = page.getByRole('button', { name: 'Fechar menu', exact: true })
    await expect(menuButton).toBeHidden()
    await expect(closeButton).toBeHidden()

    await expect(page.locator(NAV)).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect(page.locator(NAV)).toBeVisible()
    const box = await page.locator(NAV).boundingBox()
    expect(box).not.toBeNull()
    expect((box?.y ?? -1) >= 0).toBeTruthy()
  })

  test('desktop nav uses Tab between sections and arrows/Home/End inside section', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/app')

    const nav = page.locator(NAV)
    const inicio = nav.getByRole('link', { name: 'Início' })
    const agenda = nav.getByRole('link', { name: 'Agenda' })
    const modalidades = nav.getByRole('link', { name: 'Modalidades' })
    const alunos = nav.getByRole('link', { name: 'Alunos' })
    const financeiro = nav.getByRole('link', { name: 'Financeiro' })

    await expect(inicio).toHaveAttribute('tabindex', '0')
    await expect(agenda).toHaveAttribute('tabindex', '0')
    await expect(modalidades).toHaveAttribute('tabindex', '-1')
    await expect(alunos).toHaveAttribute('tabindex', '0')

    await inicio.focus()
    await expect(inicio).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(agenda).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(modalidades).toBeFocused()
    await page.keyboard.press('Home')
    await expect(agenda).toBeFocused()
    await page.keyboard.press('End')
    await expect(modalidades).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(agenda).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(alunos).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(financeiro).toBeFocused()

    await page.keyboard.press('Home')
    await expect(alunos).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/app\/alunos$/)
  })

  test('mobile drawer preserves focus trap, escape/overlay close, and roving nav keys', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/app')

    const menuButton = page.getByRole('button', { name: 'Menu' })
    const closeButton = page.getByRole('button', { name: 'Fechar menu', exact: true })
    const nav = page.locator(NAV)

    await menuButton.click()
    await expect(closeButton).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(nav.getByRole('link', { name: 'Início' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(nav.getByRole('link', { name: 'Agenda' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(nav.getByRole('link', { name: 'Modalidades' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()

    await menuButton.click()
    await expect(closeButton).toBeFocused()
    await page
      .locator('button[aria-label="Fechar menu de navegação"]')
      .click({ position: { x: 320, y: 400 } })
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()
  })

  test('mobile-to-desktop transition moves focus to visible nav item', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/app')

    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('button', { name: 'Fechar menu', exact: true })).toBeFocused()

    await page.setViewportSize({ width: 1440, height: 900 })
    const activeItem = page.locator(NAV).getByRole('link', { name: 'Início' })
    await expect(activeItem).toBeFocused()
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
  })

  test('no horizontal overflow at required breakpoints', async ({ page }) => {
    test.setTimeout(60_000)
    for (const route of ['/login', '/app', '/app/financeiro', '/termos']) {
      for (const viewport of [
        { width: 1440, height: 900 },
        { width: 1280, height: 800 },
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
        { width: 320, height: 700 },
      ]) {
        await page.setViewportSize(viewport)
        await page.goto(route)
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        )
        expect(hasOverflow, `${route} ${viewport.width}x${viewport.height}`).toBe(false)
      }
    }
  })
})
