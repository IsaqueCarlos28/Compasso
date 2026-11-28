import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Notice } from '../../../components/ui'
import { AlunoTable } from '../components/AlunoTable'
import { useAlunos } from '../hooks/useAlunos'
import { getApiErrorMessage } from '../utils/errors'

export function AlunosPage() {
  const [page, setPage] = useState(0)
  const [nomeInput, setNomeInput] = useState('')
  const [nome, setNome] = useState('')
  const [ativo, setAtivo] = useState(true)
  const size = 20

  const { data, isLoading, isRefreshing, error, refetch } = useAlunos({
    page,
    size,
    nome: nome || undefined,
    ativo,
  })

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPage(0)
    setNome(nomeInput.trim())
  }

  function handleSituacaoChange(value: string) {
    setPage(0)
    setAtivo(value === 'ativos')
  }

  const hasActiveFilters = nome.trim() !== '' || !ativo
  const isEmpty = !isLoading && !error && data?.content.length === 0

  return (
    <div className="space-y-6">
      <Card
        title="Alunos"
        description="Consulte, cadastre e acompanhe os alunos ativos e inativos."
        actions={
          <Link className="btn btn-primary" to="/app/alunos/novo">
            Cadastrar aluno
          </Link>
        }
      >
        <form className="grid gap-3 sm:grid-cols-[1fr_220px_auto]" onSubmit={handleSearch}>
          <Input
            label="Buscar por nome"
            value={nomeInput}
            onChange={(e) => setNomeInput(e.target.value)}
            placeholder="Digite o nome do aluno"
          />
          <div>
            <label className="field-label" htmlFor="alunos-situacao">
              Situação
            </label>
            <select
              id="alunos-situacao"
              className="input"
              value={ativo ? 'ativos' : 'inativos'}
              onChange={(e) => handleSituacaoChange(e.target.value)}
            >
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <Button type="submit">Buscar</Button>
            {(nome || nomeInput) && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setNomeInput('')
                  setNome('')
                  setPage(0)
                }}
              >
                Limpar
              </Button>
            )}
          </div>
        </form>
      </Card>

      {isLoading ? <p className="text-sm text-[var(--muted)]">Carregando alunos...</p> : null}

      {error && !data ? (
        <Notice variant="error" live="polite" title="Erro ao carregar alunos">
          <p>{getApiErrorMessage(error, 'Não foi possível carregar os alunos. Tente novamente.')}</p>
          <div className="mt-3">
            <Button variant="secondary" onClick={refetch}>
              Tentar novamente
            </Button>
          </div>
        </Notice>
      ) : null}

      {error && data ? (
        <Notice variant="error" live="polite" title="Não foi possível atualizar a lista de alunos">
          <p>{getApiErrorMessage(error, 'Não foi possível atualizar a lista de alunos.')}</p>
          <p className="mt-1">Os dados exibidos podem estar desatualizados.</p>
          <div className="mt-3">
            <Button variant="secondary" onClick={refetch}>
              Tentar novamente
            </Button>
          </div>
        </Notice>
      ) : null}

      {isEmpty ? (
        <Notice variant="info" title={hasActiveFilters ? 'Nenhum resultado encontrado' : 'Nenhum aluno cadastrado'}>
          {hasActiveFilters
            ? 'Não encontramos alunos com os filtros informados. Ajuste a busca ou a situação.'
            : 'Cadastre o primeiro aluno para começar a organizar suas aulas e cobranças.'}
        </Notice>
      ) : null}

      {data && data.content.length > 0 ? (
        <Card
          title="Resultados"
          description={`${data.totalElements} aluno(s) encontrado(s).`}
          actions={isRefreshing ? <span className="text-sm text-[var(--muted)]">Atualizando...</span> : null}
        >
          <AlunoTable alunos={data.content} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted)]">
              Página {data.page + 1} de {Math.max(data.totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={data.first || isRefreshing}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <Button
                variant="secondary"
                disabled={data.last || isRefreshing}
                onClick={() => setPage((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  )
}
