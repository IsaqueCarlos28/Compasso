import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Notice } from '../../../components/ui'
import { AlunoForm } from '../components/AlunoForm'
import { createAluno } from '../services/alunosApi'
import type { AlunoCreateApi } from '../types'
import type { AlunoApi } from '../types/api'
import { getAlunoFieldErrors, getApiErrorMessage } from '../utils/errors'

export function AlunoCreatePage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [serverFieldErrors, setServerFieldErrors] = useState<ReturnType<typeof getAlunoFieldErrors>>({})
  const [createdAluno, setCreatedAluno] = useState<AlunoApi | null>(null)

  async function handleSubmit(payload: AlunoCreateApi) {
    setIsSubmitting(true)
    setServerError(null)
    setServerFieldErrors({})
    try {
      const created = await createAluno(payload)
      setCreatedAluno(created)
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Não foi possível cadastrar o aluno.'))
      setServerFieldErrors(getAlunoFieldErrors(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p>
        <Link className="text-sm font-bold text-[var(--link)] underline" to="/app/alunos">
          Voltar para alunos
        </Link>
      </p>

      {createdAluno ? (
        <Card title="Aluno cadastrado" description="O cadastro foi salvo com sucesso. Escolha o próximo passo.">
          <Notice variant="success" title="Cadastro concluído">
            <p><strong>{createdAluno.nome}</strong> foi cadastrado(a). Você pode agendar uma aula ou abrir a ficha para completar informações e contratações.</p>
          </Notice>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link className="btn btn-primary" to="/app/agenda" state={{ alunoId: createdAluno.id, alunoNome: createdAluno.nome }}>
              Agendar aula
            </Link>
            <Link className="btn btn-secondary" to={`/app/alunos/${createdAluno.id}`}>
              Ir para a ficha
            </Link>
            <Link className="btn btn-ghost" to="/app/alunos">
              Voltar para lista
            </Link>
          </div>
        </Card>
      ) : (
        <Card title="Cadastrar aluno" description="Preencha os dados cadastrais do aluno. O cadastro pode ser salvo sem contratação; a contratação pode ser feita depois na ficha.">
          <AlunoForm
            mode="create"
            isSubmitting={isSubmitting}
            onCancel={() => navigate('/app/alunos')}
            onSubmit={handleSubmit}
            serverError={serverError}
            serverFieldErrors={serverFieldErrors}
          />
        </Card>
      )}
    </div>
  )
}
