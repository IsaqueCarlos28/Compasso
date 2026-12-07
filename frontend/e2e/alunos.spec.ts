import { expect, test } from '@playwright/test'

const USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

const ALUNO = {
  id: '11111111-1111-1111-1111-111111111111',
  nome: 'Ana Souza',
  telefone: '11999990000',
  email: 'ana@example.invalid',
  dataNascimento: '2000-05-10',
  observacoes: null,
  responsavelLegal: null,
  ativo: true,
}

test.describe('B1 Alunos', () => {
  test('lista, cadastra e edita aluno', async ({ page }) => {
    let created = false
    let aluno = { ...ALUNO }

    await page.route('**/api/v1/**', async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname.replace('/api/v1', '')
      const method = req.method()

      if (path === '/auth/me') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) })
      }

      if (path === '/alunos' && method === 'GET') {
        const ativo = url.searchParams.get('ativo')
        const content = created || ativo !== 'false' ? [aluno] : []
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ content, page: 0, size: 20, totalElements: content.length, totalPages: 1, first: true, last: true }),
        })
      }

      if (path === '/alunos' && method === 'POST') {
        created = true
        const body = req.postDataJSON() as Record<string, unknown>
        aluno = { ...aluno, ...body, id: aluno.id } as typeof ALUNO
        return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(aluno) })
      }

      if (path === `/alunos/${ALUNO.id}` && method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(aluno) })
      }

      if (path === `/alunos/${ALUNO.id}` && method === 'PATCH') {
        const body = req.postDataJSON() as Record<string, unknown>
        aluno = { ...aluno, ...body } as typeof ALUNO
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(aluno) })
      }

      return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' })
    })

    await page.goto('/app/alunos')
    await expect(page.getByRole('heading', { name: 'Alunos', level: 1 })).toBeVisible()
    await expect(page.getByText('Ana Souza')).toBeVisible()

    await page.getByRole('link', { name: 'Cadastrar aluno' }).click()
    await expect(page).toHaveURL(/\/app\/alunos\/novo$/)
    await page.getByLabel('Nome', { exact: true }).fill('Ana Souza')
    await page.getByLabel('Telefone/WhatsApp').fill('11999990000')
    await page.getByLabel('Data de nascimento').fill('2000-05-10')
    await page.getByRole('button', { name: 'Cadastrar aluno' }).click()

    await expect(page.getByText('O cadastro foi salvo com sucesso.')).toBeVisible()
    await page.getByRole('link', { name: 'Ir para a ficha' }).click()
    await expect(page).toHaveURL(new RegExp(`/app/alunos/${ALUNO.id}$`))
    await page.getByRole('button', { name: 'Editar' }).click()
    await page.getByLabel('E-mail (opcional)').fill('ana.nova@example.invalid')
    await page.getByRole('button', { name: 'Salvar alterações' }).click()
    await expect(page.getByText('Aluno atualizado com sucesso.')).toBeVisible()
  })
})
