import { useMemo, useState, type FormEvent } from 'react'
import { Button, Input, Notice } from '../../../components/ui'
import type { AlunoApi, AlunoCreateApi, AlunoPatchApi, ResponsavelLegalApi } from '../types'

interface FieldErrors {
  nome?: string
  telefone?: string
  dataNascimento?: string
  email?: string
  observacoes?: string
  responsavelNome?: string
  responsavelContato?: string
}

interface AlunoFormBaseProps {
  isSubmitting?: boolean
  onCancel: () => void
  serverError?: string | null
  serverFieldErrors?: FieldErrors
}

interface CreateProps extends AlunoFormBaseProps {
  mode: 'create'
  initialValue?: undefined
  submitLabel?: string
  onSubmit: (payload: AlunoCreateApi) => Promise<void> | void
}

interface EditProps extends AlunoFormBaseProps {
  mode: 'edit'
  initialValue: AlunoApi
  submitLabel?: string
  onSubmit: (payload: AlunoPatchApi) => Promise<void> | void
}

type AlunoFormProps = CreateProps | EditProps

function calculateAge(dateString: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null
  const [yearStr, monthStr, dayStr] = dateString.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  if (!year || !month || !day) return null
  const today = new Date()
  let age = today.getFullYear() - year
  const currentMonth = today.getMonth() + 1
  const currentDay = today.getDate()
  if (currentMonth < month || (currentMonth === month && currentDay < day)) age -= 1
  return age >= 0 ? age : null
}

function normalizeOptional(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

function isMinor(dateString: string): boolean {
  const age = calculateAge(dateString)
  return age !== null && age < 18
}

export function AlunoForm(props: AlunoFormProps) {
  const { mode, isSubmitting = false, onCancel, serverError, serverFieldErrors } = props
  const initial = props.mode === 'edit' ? props.initialValue : null

  const [nome, setNome] = useState(initial?.nome ?? '')
  const [telefone, setTelefone] = useState(initial?.telefone ?? '')
  const [dataNascimento, setDataNascimento] = useState(initial?.dataNascimento ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [observacoes, setObservacoes] = useState(initial?.observacoes ?? '')
  const [responsavelNome, setResponsavelNome] = useState(initial?.responsavelLegal?.nome ?? '')
  const [responsavelContato, setResponsavelContato] = useState(initial?.responsavelLegal?.contato ?? '')
  const [localErrors, setLocalErrors] = useState<FieldErrors>({})

  const minor = useMemo(() => isMinor(dataNascimento), [dataNascimento])
  const showResponsavel = minor || responsavelNome.trim() !== '' || responsavelContato.trim() !== ''

  function validate(): FieldErrors {
    const errors: FieldErrors = {}
    if (!nome.trim()) errors.nome = 'Informe o nome do aluno.'
    if (!telefone.trim()) errors.telefone = 'Informe o telefone/WhatsApp.'
    if (!dataNascimento) {
      errors.dataNascimento = 'Informe a data de nascimento.'
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(dataNascimento)) {
      errors.dataNascimento = 'Use uma data válida no formato AAAA-MM-DD.'
    } else if (calculateAge(dataNascimento) === null) {
      errors.dataNascimento = 'Informe uma data de nascimento válida.'
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Informe um e-mail válido.'
    }

    if (minor) {
      if (!responsavelNome.trim()) errors.responsavelNome = 'Informe o nome do responsável legal.'
      if (!responsavelContato.trim())
        errors.responsavelContato = 'Informe o contato do responsável legal.'
    } else if (responsavelNome.trim() || responsavelContato.trim()) {
      if (!responsavelNome.trim()) errors.responsavelNome = 'Informe o nome do responsável legal.'
      if (!responsavelContato.trim())
        errors.responsavelContato = 'Informe o contato do responsável legal.'
    }

    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validate()
    setLocalErrors(errors)
    if (Object.keys(errors).length > 0) return

    const responsavel: ResponsavelLegalApi | null =
      responsavelNome.trim() && responsavelContato.trim()
        ? { nome: responsavelNome.trim(), contato: responsavelContato.trim() }
        : null

    if (mode === 'create') {
      const payload: AlunoCreateApi = {
        nome: nome.trim(),
        telefone: telefone.trim(),
        dataNascimento,
        email: normalizeOptional(email),
        observacoes: normalizeOptional(observacoes),
        responsavelLegal: responsavel,
      }
      await props.onSubmit(payload)
      return
    }

    const payload: AlunoPatchApi = {}
    const initialValue = props.initialValue

    if (nome.trim() !== initialValue.nome) payload.nome = nome.trim()
    if (telefone.trim() !== (initialValue.telefone ?? '')) payload.telefone = telefone.trim()
    if (dataNascimento !== (initialValue.dataNascimento ?? ''))
      payload.dataNascimento = dataNascimento

    const emailValue = normalizeOptional(email)
    if (emailValue !== (initialValue.email ?? null)) payload.email = emailValue

    const obsValue = normalizeOptional(observacoes)
    if (obsValue !== (initialValue.observacoes ?? null)) payload.observacoes = obsValue

    const initialResp = initialValue.responsavelLegal
    const respChanged =
      (initialResp?.nome ?? '') !== (responsavel?.nome ?? '') ||
      (initialResp?.contato ?? '') !== (responsavel?.contato ?? '')
    if (respChanged) payload.responsavelLegal = responsavel

    await props.onSubmit(payload)
  }

  const fieldErrors: FieldErrors = { ...serverFieldErrors }
  for (const [key, value] of Object.entries(localErrors) as Array<[keyof FieldErrors, string | undefined]>) {
    if (value) fieldErrors[key] = value
  }

  return (
    <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {serverError ? (
        <Notice variant="error" live="polite" title="Não foi possível salvar">
          {serverError}
        </Notice>
      ) : null}

      <div className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Dados do aluno</p>
        <Input
          label="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          maxLength={150}
          autoComplete="name"
          error={fieldErrors.nome}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Telefone/WhatsApp"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            required
            maxLength={30}
            autoComplete="tel"
            error={fieldErrors.telefone}
          />
          <Input
            label="Data de nascimento"
            type="date"
            value={dataNascimento}
            onChange={(e) => setDataNascimento(e.target.value)}
            required
            error={fieldErrors.dataNascimento}
            helpText="Se o aluno for menor de 18 anos, os dados do responsável legal serão solicitados."
          />
        </div>

        {showResponsavel ? (
          <fieldset className="space-y-4 rounded-xl border border-[var(--border)] p-4">
            <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
              Responsável legal {minor ? '(obrigatório para menor de 18 anos)' : '(opcional)'}
            </legend>
            <p className="text-sm text-[var(--muted)]">Informe os dados do responsável junto ao cadastro do aluno menor.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nome do responsável"
                value={responsavelNome}
                onChange={(e) => setResponsavelNome(e.target.value)}
                required={minor}
                maxLength={150}
                error={fieldErrors.responsavelNome}
              />
              <Input
                label="Contato do responsável (telefone)"
                value={responsavelContato}
                onChange={(e) => setResponsavelContato(e.target.value)}
                required={minor}
                maxLength={30}
                error={fieldErrors.responsavelContato}
              />
            </div>
          </fieldset>
        ) : null}
      </div>

      <div className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Contato e observações</p>
        <Input
          label="E-mail (opcional)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={254}
          autoComplete="email"
          error={fieldErrors.email}
        />
        <div>
          <label className="field-label" htmlFor="aluno-observacoes">
            Observações (opcional)
          </label>
          <textarea
            id="aluno-observacoes"
            className="input min-h-24"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            aria-invalid={fieldErrors.observacoes ? 'true' : undefined}
            aria-describedby={fieldErrors.observacoes ? 'aluno-observacoes-error' : undefined}
          />
          {fieldErrors.observacoes ? (
            <p id="aluno-observacoes-error" className="error-text" role="status">
              {fieldErrors.observacoes}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={isSubmitting}>
          {props.submitLabel ?? (mode === 'create' ? 'Cadastrar aluno' : 'Salvar alterações')}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
