import { expect, test } from '@playwright/test'

test('renders the visual foundation and toggles theme', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: /fundação visual do compasso/i }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Primário' })).toBeVisible()

  await page.getByRole('button', { name: 'Ativar tema escuro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
})
