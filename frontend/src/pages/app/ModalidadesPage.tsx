import { useEffect, useState, type FormEvent } from 'react'
import { Button, Input, Notice } from '../../components/ui'
import { apiRequest } from '../../services/api'
import { getRateLimitMessage } from '../../services/api/errors'
import type { ApiError } from '../../types/api'
import { normalizarFrequencia, type FrequenciaCobranca, type ModalidadeGestaoApi } from '../../types/modalidade'

type Frequencia = FrequenciaCobranca
type ModalidadeGestao = ModalidadeGestaoApi

type ModalidadeForm = {
  nome: string
  descricao: string
  valorReferencia: string
  frequenciaCobrancaPadrao: '' | Frequencia
  duracaoMinutos: string
}

const emptyForm: ModalidadeForm = {
  nome: '',
  descricao: '',
  valorReferencia: '',
  frequenciaCobrancaPadrao: '',
  duracaoMinutos: '',
}

function getErrorMessage(error: unknown): string {
  const apiError = error as Partial<ApiError> | null
  const status = apiError?.status
  if (status === 409) return apiError?.problem?.detail ?? 'Não foi possível salvar a modalidade. Atualize a página e tente novamente.'
  if (status === 429)
    return getRateLimitMessage(apiError, 'Muitas tentativas. Aguarde e tente novamente.')
  if (typeof status === 'number' && status >= 500) return 'Serviço indisponível. Tente novamente.'
  if (error instanceof TypeError) return 'Falha de conexão. Verifique sua internet e tente novamente.'
  return apiError?.problem?.detail ?? apiError?.problem?.title ?? 'Não foi possível concluir. Tente novamente.'
}

function toForm(item: ModalidadeGestao): ModalidadeForm {
  return {
    nome: item.nome,
    descricao: item.descricao ?? '',
    valorReferencia: item.valorReferencia == null ? '' : String(item.valorReferencia),
    frequenciaCobrancaPadrao: normalizarFrequencia(item.frequenciaCobrancaPadrao) ?? '',
    duracaoMinutos: item.duracaoMinutos == null ? '' : String(item.duracaoMinutos),
  }
}

function validateForm(form: ModalidadeForm): string | null {
  if (!form.nome.trim()) return 'Informe o nome da modalidade.'
  if (form.nome.trim().length > 100) return 'O nome deve ter no máximo 100 caracteres.'
  if (form.descricao.length > 500) return 'A descrição deve ter no máximo 500 caracteres.'
  if (form.valorReferencia !== '') {
    const valor = Number(form.valorReferencia)
    if (!Number.isFinite(valor) || valor < 0) return 'O valor de referência não pode ser negativo.'
  }
  if (form.duracaoMinutos !== '') {
    const duracao = Number(form.duracaoMinutos)
    if (!Number.isInteger(duracao) || duracao < 1) return 'A duração deve ser um número inteiro maior que zero.'
    if (duracao > 32767) return 'A duração deve ser no máximo 32767 minutos.'
  }
  return null
}

function buildPayload(form: ModalidadeForm): Record<string, unknown> {
  return {
    nome: form.nome.trim(),
    descricao: form.descricao.trim() ? form.descricao.trim() : null,
    valorReferencia: form.valorReferencia !== '' ? Number(form.valorReferencia) : null,
    frequenciaCobrancaPadrao: form.frequenciaCobrancaPadrao || null,
    duracaoMinutos: form.duracaoMinutos !== '' ? Number(form.duracaoMinutos) : null,
  }
}

async function listModalidades(): Promise<ModalidadeGestao[]> {
  return apiRequest<ModalidadeGestao[]>('/professor/modalidades')
}

async function criarModalidade(payload: Record<string, unknown>): Promise<ModalidadeGestao> {
  return apiRequest<ModalidadeGestao>('/professor/modalidades', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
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

function formatValor(valor: number | null): string {
  if (valor == null) return ''
  return ` • R$ ${Number(valor).toFixed(2)}`
}

function formatFrequencia(valor: string | null): string {
  const freq = normalizarFrequencia(valor)
  if (freq === 'MENSAL') return 'Mensal'
  if (freq === 'POR_AULA') return 'Por aula'
  return 'Sem frequência padrão'
}

export function ModalidadesPage() {
  const [items, setItems] = useState<ModalidadeGestao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<ModalidadeForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<ModalidadeForm>(emptyForm)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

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

  useEffect(() => {
    void load()
  }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    setFormError(null)
    setNotice(null)
    const validationError = validateForm(form)
    if (validationError) {
      setFormError(validationError)
      return
    }
    setSaving(true)
    try {
      await criarModalidade(buildPayload(form))
      setForm(emptyForm)
      setNotice('Modalidade criada. Ela ainda não aparece na página pública até você publicar.')
      await load()
    } catch (e) {
      setFormError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  function startEdit(item: ModalidadeGestao) {
    setNotice(null)
    setError(null)
    setEditError(null)
    setEditingId(item.id)
    setEditForm(toForm(item))
  }

  function cancelEdit() {
    if (editSaving) return
    setEditingId(null)
    setEditError(null)
    setEditForm(emptyForm)
  }

  async function onSaveEdit(e: FormEvent, item: ModalidadeGestao) {
    e.preventDefault()
    if (editSaving) return
    setEditError(null)
    setNotice(null)
    const validationError = validateForm(editForm)
    if (validationError) {
      setEditError(validationError)
      return
    }
    setEditSaving(true)
    try {
      await patchModalidade(item.id, buildPayload(editForm))
      setNotice('Modalidade atualizada. A página pública só muda se você publicar novamente.')
      setEditingId(null)
      setEditForm(emptyForm)
      await load()
    } catch (e) {
      setEditError(getErrorMessage(e))
    } finally {
      setEditSaving(false)
    }
  }

  async function toggleAtiva(item: ModalidadeGestao) {
    setNotice(null)
    setError(null)
    try {
      if (item.ativa) {
        if (
          !window.confirm(
            `Desativar "${item.nome}"? Ela não poderá ser usada em novas contratações, mas o histórico será preservado.`,
          )
        )
          return
        await desativarModalidade(item.id)
        setNotice('Modalidade desativada. O que já está na sua página pública não muda.')
      } else {
        await patchModalidade(item.id, { ativa: true })
        setNotice('Modalidade reativada.')
      }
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
          Esta é a sua lista de modalidades, vista só por você. Mudanças aqui não alteram a página pública, que é publicada separadamente.
        </p>
      </div>

      {notice ? (
        <Notice variant="success" title="Atualizado" live="polite">
          {notice}
        </Notice>
      ) : null}
      {error ? (
        <Notice variant="error" title="Erro" live="polite">
          {error}
        </Notice>
      ) : null}

      <section className="card space-y-4 p-5">
        <h3 className="text-base font-semibold">Nova modalidade</h3>
        <form className="space-y-4" onSubmit={(e) => void onCreate(e)} noValidate aria-label="Nova modalidade">
          <Input
            label="Nome"
            value={form.nome}
            onChange={(e) => setForm((c) => ({ ...c, nome: e.target.value }))}
            required
            maxLength={100}
            disabled={saving}
          />
          <div>
            <label className="field-label" htmlFor="mod-desc">
              Descrição (opcional)
            </label>
            <textarea
              id="mod-desc"
              className="input min-h-[80px]"
              value={form.descricao}
              onChange={(e) => setForm((c) => ({ ...c, descricao: e.target.value }))}
              maxLength={500}
              disabled={saving}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Valor de referência (opcional)"
              type="number"
              min="0"
              step="0.01"
              value={form.valorReferencia}
              onChange={(e) => setForm((c) => ({ ...c, valorReferencia: e.target.value }))}
              disabled={saving}
            />
            <div>
              <label className="field-label" htmlFor="mod-freq">
                Frequência padrão
              </label>
              <select
                id="mod-freq"
                className="input"
                value={form.frequenciaCobrancaPadrao}
                onChange={(e) =>
                  setForm((c) => ({ ...c, frequenciaCobrancaPadrao: e.target.value as '' | Frequencia }))
                }
                disabled={saving}
              >
                <option value="">Sem padrão</option>
                <option value="MENSAL">Mensal</option>
                <option value="POR_AULA">Por aula</option>
              </select>
            </div>
            <Input
              label="Duração em minutos (opcional)"
              type="number"
              min="1"
              max="32767"
              step="1"
              value={form.duracaoMinutos}
              onChange={(e) => setForm((c) => ({ ...c, duracaoMinutos: e.target.value }))}
              disabled={saving}
            />
          </div>
          {formError ? (
            <p className="error-text" role="status" aria-live="polite">
              {formError}
            </p>
          ) : null}
          <Button type="submit" loading={saving} disabled={saving}>
            Criar modalidade
          </Button>
        </form>
      </section>

      <section className="card space-y-3 p-5">
        <h3 className="text-base font-semibold">Modalidades cadastradas</h3>
        {loading ? <p className="text-sm text-[var(--muted)]">Carregando...</p> : null}
        {!loading && items.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Nenhuma modalidade cadastrada.</p>
        ) : null}
        <ul className="space-y-3">
          {items.map((m) => {
            const isEditing = editingId === m.id
            return (
              <li
                key={m.id}
                className="rounded-[var(--radius-sm)] border border-[var(--border)] p-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--ink)]">
                      {m.nome}{' '}
                      {!m.ativa ? <span className="text-xs text-[var(--muted)]">(inativa)</span> : null}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {formatFrequencia(m.frequenciaCobrancaPadrao)}
                      {formatValor(m.valorReferencia)}
                      {m.duracaoMinutos != null ? ` • ${m.duracaoMinutos} min` : ''}
                    </p>
                    {m.descricao ? <p className="text-sm text-[var(--muted)]">{m.descricao}</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => (isEditing ? cancelEdit() : startEdit(m))}
                      disabled={editSaving && isEditing}
                    >
                      {isEditing ? 'Fechar edição' : 'Editar'}
                    </Button>
                    <Button variant="secondary" type="button" onClick={() => void toggleAtiva(m)} disabled={editSaving}>
                      {m.ativa ? 'Desativar' : 'Reativar'}
                    </Button>
                  </div>
                </div>

                {isEditing ? (
                  <form
                    className="mt-4 space-y-4 border-t border-[var(--border)] pt-4"
                    onSubmit={(e) => void onSaveEdit(e, m)}
                    noValidate
                    aria-label={`Editar modalidade ${m.nome}`}
                  >
                    <Input
                      label="Nome"
                      value={editForm.nome}
                      onChange={(e) => setEditForm((c) => ({ ...c, nome: e.target.value }))}
                      required
                      maxLength={100}
                      disabled={editSaving}
                    />
                    <div>
                      <label className="field-label" htmlFor={`edit-desc-${m.id}`}>
                        Descrição (opcional)
                      </label>
                      <textarea
                        id={`edit-desc-${m.id}`}
                        className="input min-h-[80px]"
                        value={editForm.descricao}
                        onChange={(e) => setEditForm((c) => ({ ...c, descricao: e.target.value }))}
                        maxLength={500}
                        disabled={editSaving}
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label="Valor de referência (opcional)"
                        type="number"
                        min="0"
                        step="0.01"
                        value={editForm.valorReferencia}
                        onChange={(e) => setEditForm((c) => ({ ...c, valorReferencia: e.target.value }))}
                        disabled={editSaving}
                      />
                      <div>
                        <label className="field-label" htmlFor={`edit-freq-${m.id}`}>
                          Frequência padrão
                        </label>
                        <select
                          id={`edit-freq-${m.id}`}
                          className="input"
                          value={editForm.frequenciaCobrancaPadrao}
                          onChange={(e) =>
                            setEditForm((c) => ({
                              ...c,
                              frequenciaCobrancaPadrao: e.target.value as '' | Frequencia,
                            }))
                          }
                          disabled={editSaving}
                        >
                          <option value="">Sem padrão</option>
                          <option value="MENSAL">Mensal</option>
                          <option value="POR_AULA">Por aula</option>
                        </select>
                      </div>
                      <Input
                        label="Duração em minutos (opcional)"
                        type="number"
                        min="1"
                        max="32767"
                        step="1"
                        value={editForm.duracaoMinutos}
                        onChange={(e) => setEditForm((c) => ({ ...c, duracaoMinutos: e.target.value }))}
                        disabled={editSaving}
                      />
                    </div>
                    {editError ? (
                      <p className="error-text" role="status" aria-live="polite">
                        {editError}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" loading={editSaving} disabled={editSaving}>
                        Salvar alterações
                      </Button>
                      <Button type="button" variant="secondary" onClick={cancelEdit} disabled={editSaving}>
                        Cancelar
                      </Button>
                    </div>
                  </form>
                ) : null}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
