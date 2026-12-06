import { useEffect, useState, type FormEvent } from 'react'
import { Button, Input, Notice } from '../../components/ui'
import { apiRequest } from '../../services/api'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'

type Frequencia = 'MENSAL' | 'POR_AULA'

interface ModalidadeGestao {
  id: string
  nome: string
  descricao: string | null
  valorReferencia: number | null
  frequenciaCobrancaPadrao: Frequencia | null
  duracaoMinutos: number | null
  ativa: boolean
}

function getErrorMessage(error: unknown): string {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 409) return apiError?.problem?.detail ?? 'Conflito ao salvar modalidade.'
  if (status === 429) return getRateLimitMessage(apiError, 'Muitas solicita??es. Aguarde e tente novamente.')
  if (typeof status === 'number' && status >= 500) return 'Servi?o indispon?vel. Tente novamente.'
  if (error instanceof TypeError) return 'Falha de conex?o. Verifique sua internet.'
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'N?o foi poss?vel concluir a opera??o.'
}

async function listModalidades(): Promise<ModalidadeGestao[]> {
  return apiRequest<ModalidadeGestao[]>('/professor/modalidades')
}

async function criarModalidade(payload: Record<string, unknown>): Promise<ModalidadeGestao> {
  return apiRequest<ModalidadeGestao>('/professor/modalidades', { method: 'POST', body: JSON.stringify(payload) })
}

async function patchModalidade(id: string, payload: Record<string, unknown>): Promise<ModalidadeGestao> {
  return apiRequest<ModalidadeGestao>(`/professor/modalidades/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/merge-patch+json' },
    body: JSON.stringify(payload),
  })
}

async function desativarModalidade(id: string): Promise<void> {
  await apiRequest<void>(`/professor/modalidades/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

const emptyForm = { nome: '', descricao: '', valorReferencia: '', frequenciaCobrancaPadrao: '' as '' | Frequencia, duracaoMinutos: '' }

export function ModalidadesPage() {
  const [items, setItems] = useState<ModalidadeGestao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      setItems(await listModalidades())
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setNotice(null)
    if (!form.nome.trim()) { setFormError('Informe o nome da modalidade.'); return }
    setSaving(true)
    try {
      const payload: Record<string, unknown> = { nome: form.nome.trim() }
      payload.descricao = form.descricao.trim() ? form.descricao.trim() : null
      payload.valorReferencia = form.valorReferencia !== '' ? Number(form.valorReferencia) : null
      payload.frequenciaCobrancaPadrao = form.frequenciaCobrancaPadrao || null
      payload.duracaoMinutos = form.duracaoMinutos !== '' ? Number(form.duracaoMinutos) : null
      await criarModalidade(payload)
      setForm(emptyForm)
      setNotice('Modalidade criada. Ela ainda n?o aparece na p?gina p?blica at? voc? publicar.')
      await load()
    } catch (e) {
      setFormError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function toggleAtiva(item: ModalidadeGestao) {
    setNotice(null)
    setError(null)
    try {
      if (item.ativa) {
        if (!window.confirm(`Desativar "${item.nome}"? Ela n?o poder? ser usada em novas contrata??es, mas o hist?rico ser? preservado.`)) return
        await desativarModalidade(item.id)
        setNotice('Modalidade desativada. C?pias j? publicadas permanecem inalteradas.')
      } else {
        await patchModalidade(item.id, { ativa: true })
        setNotice('Modalidade reativada.')
      }
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }

  async function editarNome(item: ModalidadeGestao) {
    const nome = window.prompt('Novo nome da modalidade:', item.nome)
    if (nome == null) return
    const trimmed = nome.trim()
    if (!trimmed) return
    setNotice(null)
    try {
      await patchModalidade(item.id, { nome: trimmed })
      setNotice('Modalidade atualizada. A p?gina p?blica s? muda se voc? publicar novamente.')
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Modalidades</h2>
        <p className="text-sm text-[var(--muted)]">
          Cat?logo interno do professor. Criar/editar/desativar n?o altera a p?gina p?blica; a publica??o ? uma a??o separada.
        </p>
      </div>

      {notice ? <Notice variant="success" title="Atualizado" live="polite">{notice}</Notice> : null}
      {error ? <Notice variant="error" title="Erro" live="polite">{error}</Notice> : null}

      <section className="card p-5 space-y-4">
        <h3 className="text-base font-semibold">Nova modalidade</h3>
        <form className="space-y-4" onSubmit={onCreate}>
          <Input label="Nome" value={form.nome} onChange={(e) => setForm((c) => ({ ...c, nome: e.target.value }))} required />
          <div>
            <label className="field-label" htmlFor="mod-desc">Descri??o (opcional)</label>
            <textarea id="mod-desc" className="input min-h-[80px]" value={form.descricao} onChange={(e) => setForm((c) => ({ ...c, descricao: e.target.value }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Valor refer?ncia (opcional)" type="number" min="0" step="0.01" value={form.valorReferencia} onChange={(e) => setForm((c) => ({ ...c, valorReferencia: e.target.value }))} />
            <div>
              <label className="field-label" htmlFor="mod-freq">Frequ?ncia padr?o</label>
              <select id="mod-freq" className="input" value={form.frequenciaCobrancaPadrao} onChange={(e) => setForm((c) => ({ ...c, frequenciaCobrancaPadrao: e.target.value as '' | Frequencia }))}>
                <option value="">Sem padr?o</option>
                <option value="MENSAL">Mensal</option>
                <option value="POR_AULA">Por aula</option>
              </select>
            </div>
            <Input label="Dura??o (min, opcional)" type="number" min="1" step="1" value={form.duracaoMinutos} onChange={(e) => setForm((c) => ({ ...c, duracaoMinutos: e.target.value }))} />
          </div>
          {formError ? <p className="error-text" role="status">{formError}</p> : null}
          <Button type="submit" loading={saving}>Criar modalidade</Button>
        </form>
      </section>

      <section className="card p-5 space-y-3">
        <h3 className="text-base font-semibold">Modalidades cadastradas</h3>
        {loading ? <p className="text-sm text-[var(--muted)]">Carregando...</p> : null}
        {!loading && items.length === 0 ? <p className="text-sm text-[var(--muted)]">Nenhuma modalidade cadastrada.</p> : null}
        <ul className="space-y-3">
          {items.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-[var(--ink)]">
                  {m.nome} {!m.ativa ? <span className="text-xs text-[var(--muted)]">(inativa)</span> : null}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {m.frequenciaCobrancaPadrao === 'MENSAL' ? 'Mensal' : m.frequenciaCobrancaPadrao === 'POR_AULA' ? 'Por aula' : 'Sem frequ?ncia padr?o'}
                  {m.valorReferencia != null ? ` ? R$ ${Number(m.valorReferencia).toFixed(2)}` : ''}
                  {m.duracaoMinutos != null ? ` ? ${m.duracaoMinutos} min` : ''}
                </p>
                {m.descricao ? <p className="text-sm text-[var(--muted)]">{m.descricao}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" type="button" onClick={() => void editarNome(m)}>Editar nome</Button>
                <Button variant="secondary" type="button" onClick={() => void toggleAtiva(m)}>{m.ativa ? 'Desativar' : 'Reativar'}</Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
