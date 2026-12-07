import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { routes } from '../src/app/router'

const AUTH_USER = {
  id: '019b9f2d-0000-7000-8000-000000000001',
  email: 'professor@exemplo.test',
  emailVerificado: true,
  termosAceitos: true,
}

const MODALIDADE_ID = '11111111-1111-1111-1111-111111111111'

const MODALIDADES = [
  {
    id: MODALIDADE_ID,
    nome: 'Piano',
    descricao: 'Aulas individuais',
    valorReferencia: 150,
    frequenciaCobrancaPadrao: 'MENSAL' as const,
    duracaoMinutos: 60,
    ativa: true,
  },
]

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<App router={router} />)
}

type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>
type WriteHandler = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function problem(body: unknown, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  })
}

function mockFetch(handler: Handler) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    return Promise.resolve(handler(url, init))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Mock padrão de listagem + auth, delegando PATCH/POST/DELETE para o teste. */
function mockBase(onWrite?: WriteHandler, modalidades: typeof MODALIDADES = MODALIDADES) {
  return mockFetch((url, init) => {
    if (url.endsWith('/auth/me')) return json(AUTH_USER)
    if (url.endsWith('/professor/modalidades') && (!init?.method || init.method === 'GET')) {
      return json(modalidades)
    }
    if (onWrite) {
      const result = onWrite(url, init)
      if (result) return result
    }
    return new Response(null, { status: 404 })
  })
}

async function openEdit(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText('Piano')
  await user.click(screen.getByRole('button', { name: /editar/i }))
  return screen.getByRole('form', { name: /editar modalidade piano/i })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ModalidadesPage', () => {
  it('edita todos os campos da modalidade via PATCH merge-patch', async () => {
    const user = userEvent.setup()
    let modalidades = structuredClone(MODALIDADES)
    const patchBodies: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body))
        patchBodies.push(body)
        modalidades = modalidades.map((m) => (m.id === MODALIDADE_ID ? { ...m, ...body } : m))
        return json(modalidades[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    const editNome = within(form).getByLabelText(/^nome$/i) as HTMLInputElement
    await user.clear(editNome)
    await user.type(editNome, 'Piano Avançado')

    const editDesc = within(form).getByLabelText(/descri/i) as HTMLTextAreaElement
    await user.clear(editDesc)
    await user.type(editDesc, 'Aulas individuais e teoria')

    const editValor = within(form).getByLabelText(/valor de refer/i) as HTMLInputElement
    await user.clear(editValor)
    await user.type(editValor, '200')

    const editFreq = within(form).getByLabelText(/frequ.ncia padr/i) as HTMLSelectElement
    await user.selectOptions(editFreq, 'POR_AULA')

    const editDur = within(form).getByLabelText(/dura.*min.*opcional/i) as HTMLInputElement
    await user.clear(editDur)
    await user.type(editDur, '45')

    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    await waitFor(() => expect(patchBodies).toHaveLength(1))
    expect(patchBodies[0]).toEqual({
      nome: 'Piano Avançado',
      descricao: 'Aulas individuais e teoria',
      valorReferencia: 200,
      frequenciaCobrancaPadrao: 'POR_AULA',
      duracaoMinutos: 45,
    })
    expect(await screen.findByText(/modalidade atualizada/i)).toBeInTheDocument()
  })

  it('mostra validação e não envia PATCH quando o nome está vazio', async () => {
    const user = userEvent.setup()
    const patchBodies: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        patchBodies.push(JSON.parse(String(init.body)))
        return json(MODALIDADES[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    await user.clear(within(form).getByLabelText(/^nome$/i))
    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/informe o nome da modalidade/i)).toBeInTheDocument()
    expect(patchBodies).toHaveLength(0)
  })

  it('rejeita valor de referência negativo sem enviar PATCH', async () => {
    const user = userEvent.setup()
    const patchBodies: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        patchBodies.push(JSON.parse(String(init.body)))
        return json(MODALIDADES[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    const editValor = within(form).getByLabelText(/valor de refer/i) as HTMLInputElement
    await user.clear(editValor)
    await user.type(editValor, '-5')
    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/valor de referência não pode ser negativo/i)).toBeInTheDocument()
    expect(patchBodies).toHaveLength(0)
  })

  it('rejeita duração inválida (zero) sem enviar PATCH', async () => {
    const user = userEvent.setup()
    const patchBodies: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        patchBodies.push(JSON.parse(String(init.body)))
        return json(MODALIDADES[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    const editDur = within(form).getByLabelText(/dura.*min.*opcional/i) as HTMLInputElement
    await user.clear(editDur)
    await user.type(editDur, '0')
    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/duração deve ser um número inteiro maior que zero/i)).toBeInTheDocument()
    expect(patchBodies).toHaveLength(0)
  })

  it('envia null ao limpar campos opcionais', async () => {
    const user = userEvent.setup()
    let sent: unknown = null
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        sent = JSON.parse(String(init.body))
        return json(MODALIDADES[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    await user.clear(within(form).getByLabelText(/descri/i))
    await user.clear(within(form).getByLabelText(/valor de refer/i))
    await user.selectOptions(within(form).getByLabelText(/frequ.ncia padr/i), '')
    await user.clear(within(form).getByLabelText(/dura.*min.*opcional/i))

    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    await waitFor(() => expect(sent).not.toBeNull())
    expect(sent).toEqual({
      nome: 'Piano',
      descricao: null,
      valorReferencia: null,
      frequenciaCobrancaPadrao: null,
      duracaoMinutos: null,
    })
  })

  it('preserva dados e mostra erro quando PATCH falha com 409', async () => {
    const user = userEvent.setup()
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        return problem({ detail: 'Conflito ao salvar' }, 409)
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    const editNome = within(form).getByLabelText(/^nome$/i) as HTMLInputElement
    await user.clear(editNome)
    await user.type(editNome, 'Piano 2')
    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/conflito ao salvar/i)).toBeInTheDocument()
    expect(within(form).getByLabelText(/^nome$/i)).toHaveValue('Piano 2')
  })

  it('trata erro 5xx com mensagem de indisponibilidade e preserva edição', async () => {
    const user = userEvent.setup()
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        return problem({ title: 'Erro' }, 503)
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    const editNome = within(form).getByLabelText(/^nome$/i) as HTMLInputElement
    await user.clear(editNome)
    await user.type(editNome, 'Piano 503')
    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/serviço indisponível/i)).toBeInTheDocument()
    expect(within(form).getByLabelText(/^nome$/i)).toHaveValue('Piano 503')
  })

  it('trata 429 com mensagem de limite de requisições', async () => {
    const user = userEvent.setup()
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        return problem({ detail: 'Muitas requisições' }, 429, { 'Retry-After': '120' })
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    await user.click(within(form).getByRole('button', { name: /salvar altera/i }))

    expect(await screen.findByText(/muitas tentativas/i)).toBeInTheDocument()
    expect(screen.getByText(/2 minutos/i)).toBeInTheDocument()
  })

  it('bloqueia duplo envio enquanto o PATCH está pendente', async () => {
    const user = userEvent.setup()
    let resolvePatch!: (value: Response) => void
    const patchCalls: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        patchCalls.push(JSON.parse(String(init.body)))
        return new Promise<Response>((resolve) => {
          resolvePatch = resolve
        })
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)
    const save = within(form).getByRole('button', { name: /salvar altera/i })

    await user.click(save)
    await waitFor(() => expect(patchCalls).toHaveLength(1))
    // Segundo clique enquanto pendente não deve disparar outro PATCH (botão desabilitado).
    await user.click(save)
    expect(patchCalls).toHaveLength(1)

    resolvePatch(json(MODALIDADES[0]))
    expect(await screen.findByText(/modalidade atualizada/i)).toBeInTheDocument()
  })

  it('cancelar edição não envia PATCH', async () => {
    const user = userEvent.setup()
    const patchCalls: unknown[] = []
    mockBase((url, init) => {
      if (url.includes('/professor/modalidades/') && init?.method === 'PATCH') {
        patchCalls.push(JSON.parse(String(init.body)))
        return json(MODALIDADES[0])
      }
      return undefined
    })

    renderAt('/app/aulas/modalidades')
    const form = await openEdit(user)

    await user.clear(within(form).getByLabelText(/^nome$/i))
    await user.type(within(form).getByLabelText(/^nome$/i), 'Descartar')
    await user.click(within(form).getByRole('button', { name: /^cancelar$/i }))

    await waitFor(() => expect(screen.queryByRole('form', { name: /editar modalidade/i })).not.toBeInTheDocument())
    expect(patchCalls).toHaveLength(0)
  })

  it('cria modalidade via POST e atualiza a lista', async () => {
    const user = userEvent.setup()
    const postBodies: unknown[] = []
    let modalidades = structuredClone(MODALIDADES)
    mockFetch((url, init) => {
      if (url.endsWith('/auth/me')) return json(AUTH_USER)
      if (url.endsWith('/professor/modalidades') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        postBodies.push(body)
        const created = {
          id: '22222222-2222-2222-2222-222222222222',
          ativa: true,
          ...body,
        }
        modalidades = [...modalidades, created]
        return json(created, 201)
      }
      if (url.endsWith('/professor/modalidades') && (!init?.method || init.method === 'GET')) {
        return json(modalidades)
      }
      return new Response(null, { status: 404 })
    })

    renderAt('/app/aulas/modalidades')
    await screen.findByText('Piano')

    await user.type(screen.getByLabelText(/^nome$/i), 'Violão')
    await user.click(screen.getByRole('button', { name: /criar modalidade/i }))

    await waitFor(() => expect(postBodies).toHaveLength(1))
    expect(postBodies[0]).toEqual({
      nome: 'Violão',
      descricao: null,
      valorReferencia: null,
      frequenciaCobrancaPadrao: null,
      duracaoMinutos: null,
    })
    expect(await screen.findByText(/modalidade criada/i)).toBeInTheDocument()
    expect(await screen.findByText('Violão')).toBeInTheDocument()
  })
})
