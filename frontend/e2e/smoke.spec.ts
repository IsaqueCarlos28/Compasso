import { expect, test } from '@playwright/test'

test('shows the Compasso frontend foundation', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /fundação do frontend pronta para evoluir/i }),
  ).toBeVisible()
})
