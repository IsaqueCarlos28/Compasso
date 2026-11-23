import { expect, test } from '@playwright/test'

const NAV = 'nav[aria-label="Seções administrativas"]'

test.describe('AdminLayout responsive and keyboard navigation', () => {
  test('desktop hides mobile controls and keeps sidebar accessible on scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')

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

  test('desktop nav uses single tab stop and supports arrows/home/end/enter/space', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const nav = page.locator(NAV)
    const visao = nav.getByRole('button', { name: 'Visão geral' })
    const alunos = nav.getByRole('button', { name: 'Alunos (demonstração)' })
    const agenda = nav.getByRole('button', { name: 'Agenda (demonstração)' })
    const config = nav.getByRole('button', { name: 'Configurações (demonstração)' })

    await expect(visao).toHaveAttribute('tabindex', '0')
    await expect(alunos).toHaveAttribute('tabindex', '-1')

    await visao.focus()
    await expect(visao).toBeFocused()

    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('ArrowDown')
    await expect(alunos).toBeFocused()
    await page.keyboard.press('End')
    await expect(config).toBeFocused()
    await page.keyboard.press('Home')
    await expect(visao).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(config).toBeFocused()
    const scrollAfter = await page.evaluate(() => window.scrollY)
    expect(scrollAfter).toBe(scrollBefore)

    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    await expect(alunos).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(alunos).toHaveAttribute('aria-current', 'page')

    await page.keyboard.press('ArrowDown')
    await expect(agenda).toBeFocused()
    await page.keyboard.press('Space')
    await expect(agenda).toHaveAttribute('aria-current', 'page')

    // Single tab stop: Tab leaves nav, Shift+Tab returns to roving item.
    await page.keyboard.press('Tab')
    const focusInNavAfterTab = await page.evaluate((sel) => {
      const navEl = document.querySelector(sel)
      return !!navEl && navEl.contains(document.activeElement)
    }, NAV)
    expect(focusInNavAfterTab).toBe(false)

    await page.keyboard.press('Shift+Tab')
    await expect(agenda).toBeFocused()

    // Shift+Tab from nav should exit backwards
    // Move focus to visao for deterministic previous check
    await page.keyboard.press('Home')
    await expect(visao).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    const focusInNavAfterShiftTab = await page.evaluate((sel) => {
      const navEl = document.querySelector(sel)
      return !!navEl && navEl.contains(document.activeElement)
    }, NAV)
    expect(focusInNavAfterShiftTab).toBe(false)
  })

  test('mobile drawer preserves focus trap, escape/overlay close, and roving nav keys', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const menuButton = page.getByRole('button', { name: 'Menu' })
    const closeButton = page.getByRole('button', { name: 'Fechar menu', exact: true })
    const nav = page.locator(NAV)

    await menuButton.click()
    await expect(closeButton).toBeFocused()

    // Trap + single nav tab stop
    await page.keyboard.press('Tab')
    await expect(nav.getByRole('button', { name: 'Visão geral' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(closeButton).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(nav.getByRole('button', { name: 'Visão geral' })).toBeFocused()

    // Arrow keys in mobile drawer
    await page.keyboard.press('ArrowDown')
    await expect(nav.getByRole('button', { name: 'Alunos (demonstração)' })).toBeFocused()
    await page.keyboard.press('Home')
    await expect(nav.getByRole('button', { name: 'Visão geral' })).toBeFocused()

    // Enter/Space activate in mobile drawer
    await page.keyboard.press('ArrowDown')
    await expect(nav.getByRole('button', { name: 'Alunos (demonstração)' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()

    await menuButton.click()
    await expect(closeButton).toBeFocused()
    await page.keyboard.press('Tab') // focus roving nav item (Alunos, active)
    await expect(nav.getByRole('button', { name: 'Alunos (demonstração)' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(nav.getByRole('button', { name: 'Agenda (demonstração)' })).toBeFocused()
    await page.keyboard.press('Space')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()

    // Escape closes and restores focus
    await page.keyboard.press('Escape')
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()

    // Overlay closes and restores focus
    await menuButton.click()
    await expect(closeButton).toBeFocused()
    await page.locator('button[aria-label="Fechar menu de navegação"]').click({ position: { x: 320, y: 400 } })
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()

    // Selecting nav item closes menu
    await menuButton.click()
    await expect(closeButton).toBeFocused()
    await nav.getByRole('button', { name: 'Alunos (demonstração)' }).click()
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await expect(menuButton).toBeFocused()
  })

  test('mobile-to-desktop transition moves focus to visible nav item', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('button', { name: 'Fechar menu', exact: true })).toBeFocused()

    await page.setViewportSize({ width: 1440, height: 900 })
    const activeItem = page.locator(NAV).getByRole('button', { name: 'Visão geral' })
    await expect(activeItem).toBeFocused()
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
  })

  test('no horizontal overflow at required breakpoints', async ({ page }) => {
    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 700 },
    ]) {
      await page.setViewportSize(viewport)
      await page.goto('/')
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      )
      expect(hasOverflow, `${viewport.width}x${viewport.height}`).toBe(false)
    }
  })
})
