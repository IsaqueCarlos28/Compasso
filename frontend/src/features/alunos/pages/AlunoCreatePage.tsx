import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { AlunoForm } from '../components/AlunoForm'
import { createAluno } from '../services/alunosApi'
import type { AlunoCreateApi } from '../types'
import { getAlunoFieldErrors, getApiErrorMessage } from '../utils/errors'

export function AlunoCreatePage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<ReturnType<typeof getAlunoFieldErrors>>(
    {},
  )

  async function handleSubmit(payload: AlunoCreateApi) {
    setIsSubmitting(true)
    setServerError(null)
    setServerFieldErrors({})
    try {
      const created = await createAluno(payload)
      navigate(`/app/alunos/${created.id}`, {
        replace: true,
        state: { notice: 'Aluno cadastrado com sucesso.' },
      })
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Não foi possível cadastrar o aluno.'))
      setServerFieldErrors(getAlunoFieldErrors(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <p>
        <Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">
          Voltar para alunos
        </Link>
      </p>
      <Card title="Cadastrar aluno" description="Preencha os dados cadastrais do aluno.">
        <AlunoForm
          mode="create"
          isSubmitting={isSubmitting}
          onCancel={() => navigate('/app/alunos')}
          onSubmit={handleSubmit}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
        />
      </Card>
    </div>
  )
}
