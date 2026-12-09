# SPEC — Aluno

**Status:** núcleo, reativação, exportação individual, inativação transversal, histórico de aulas e anonimização transversal RF40 implementados. A limpeza de textos livres inclui `AULA.observacoes` e `PAGAMENTO.descricao`, inclusive cobranças canceladas por exceção controlada no banco, preservando histórico financeiro.
**Módulo:** `aluno`  
**Rastreabilidade:** RF11–RF15, RF37, RF39–RF40; RN15–RN19; A09; A14; D-012.

## 1. Objetivo e responsabilidade

Administrar o cadastro e o ciclo de vida dos alunos do professor, incluindo consulta e histórico de aulas. Aluno não possui conta, login ou área própria no MVP.

## 2. Funcionalidades do MVP

- Cadastrar, listar, buscar e consultar aluno.
- Editar dados cadastrais e responsável legal.
- Consultar histórico de aulas com data e status.
- Inativar e reativar aluno.
- Exportar dados do aluno em CSV com confirmação de senha (RF39).
- Excluir/anonimizar dados do aluno manualmente, apresentando resumo e exigindo confirmação de senha (RF40), respeitando retenções legais e registros financeiros.

## 3. Regras de negócio

- Nome, telefone/WhatsApp e data de nascimento são obrigatórios (RN15).
- CPF e RG não são exigidos; não solicitar dados sensíveis desnecessários.
- Menor de 18 anos exige nome e contato do responsável legal (RN16). Validação considera data de nascimento no momento da operação.
- Aluno pertence a um único professor; identidade do professor vem da sessão.
- A listagem padrão considera somente alunos ativos; inativos são consultados com `ativo=false`.
- Inativar: ocultar da lista ativa, registrar data, cancelar aulas futuras e cobranças pendentes ligadas a essas aulas, encerrar todas as contratações ativas. Cobranças pagas ligadas a aulas futuras não são alteradas; demais cobranças pendentes continuam disponíveis para baixa/cancelamento (RN17, RF15).
- Antes de confirmar inativação, apresentar resumo de quantas aulas/cobranças serão canceladas e avisar sobre cobranças pagas relacionadas (RF15). A operação efetiva deve revalidar os dados dentro da transação.
- Aluno inativo não pode receber novas aulas nem novas contratações até ser reativado. A validação ocorre no backend, nos Services, sem confiar em estado enviado pelo cliente.
- Reativar não recria aulas canceladas nem reativa contratação encerrada.
- Reativação limpa a data de inativação e exige que o aluno esteja inativo e não anonimizado; caso contrário retorna 409.
- Um aluno pode manter várias contratações simultâneas, com no máximo uma ativa por modalidade. A listagem administrativa (`GET /alunos`) retorna `planosResumo` como coleção: uma entrada por contratação, incluindo ativas e encerradas, e array vazio quando não há contratação. O antigo resumo singular `planoResumo` e o status `SEM_PLANO` deixam de existir; ausência de contratação é representada por `planosResumo: []`.
- Cada entrada de `planosResumo` contém `planoId`, `modalidadeId`, `modalidadeNome`, `frequenciaCobranca`, `valor`, `status` (`ATIVO`/`ENCERRADO`) e `encerradoEm` (nulo quando ativa). A coleção é calculada no backend, sem N+1; o frontend não infere nem monta a lista a partir de chamadas por aluno.
- A ordenação de `planosResumo` é total e determinística: contratações ativas primeiro (ordenadas por `modalidadeNome`); em seguida as encerradas por `encerradoEm` decrescente, com empate por `modalidadeNome`; em qualquer empate remanescente, `planoId` crescente. A ficha do aluno (`GET /alunos/{alunoId}/planos`) retorna a mesma visão completa de contratações ativas e encerradas.
- Contratação encerrada permanece no histórico e na coleção; não pode ser reativada. A anonimização do aluno não remove contratações nem `modalidadeNome`, pois não são dados pessoais; remove apenas os dados pessoais e textos livres previstos no RF40.
- Exportação CSV (RF39) exige a senha do professor e inclui `id`, `nome`, `telefone`, `email`, `dataNascimento`, `observacoes`, `responsavelNome`, `responsavelContato`, `ativo`, `inativadoEm`, `anonimizadoEm`, `criadoEm` e `atualizadoEm`, em UTF-8, com terminador `\r\n` e escaping RFC 4180. Valores iniciados por `=`, `+`, `-` ou `@`, ignorando espaços e caracteres de controle anteriores, recebem um apóstrofo apenas na exportação para evitar injeção de fórmula; o conteúdo persistido não é alterado. Senha inválida retorna 403.
- Anonimização (RF40) exige senha e confirmação explícita. Substitui o nome por `Aluno anonimizado`, limpa telefone, e-mail, data de nascimento, observações, responsável legal e `responsavel_informado_em`, preenche `anonimizado_em` e marca o aluno como inativo. Também limpa textos livres associados ao aluno em outros módulos: `AULA.observacoes` e `PAGAMENTO.descricao`, preservando IDs, vínculos, valores, datas, status e demais dados históricos. A operação é transversal e coordenada por caso de uso em `application`, na mesma transação; `agenda` e `financeiro` expõem operações próprias para limpar seus campos, sem acesso cruzado a Repositories. A prévia lista os campos e textos que serão removidos, incluindo `responsavelLegal.informadoEm`, e os registros preservados, com quantidades de aulas e cobranças afetadas. É estado final e bloqueia edição, reativação e nova anonimização com 409.
- Histórico de aulas é consultado em `AULA`; não criar tabela de histórico.
- Aluno não pode acessar a API administrativa.

## 4. Modelo e persistência

A14 v3.5:
- `ALUNO` pertence a `PROFESSOR` por FK composta (aluno + professor).
- Dados do responsável são condicionais para menores. `responsavelLegal.contato` representa exclusivamente telefone e aceita até 30 caracteres, conforme DTO e OpenAPI; o `VARCHAR(254)` da coluna é apenas capacidade física e não amplia o contrato.
- Anonimização preserva registros financeiros/aulas necessários sem identificação, conforme retenção.
- A estrutura exata de campos deve seguir A14 e migrations; não acrescentar CPF/RG ou credenciais.

## 5. API

- `GET /alunos`: lista paginada e filtro por nome/ativo; sem o parâmetro `ativo`, retorna somente alunos ativos. Cada item inclui `planosResumo` com uma entrada por contratação (ativas e encerradas) e `pendenciasResumo`; aluno sem contratação retorna `planosResumo: []`.
- `POST /alunos`: cadastro.
- `GET /alunos/{alunoId}`: detalhe.
- `PATCH /alunos/{alunoId}`: atualização parcial (JSON Merge Patch, RFC 7396); campos omitidos preservam o valor atual, inclusive dentro de `responsavelLegal`, e `null` limpa o campo quando permitido, revalidando RN16.
- `GET /alunos/{alunoId}/historico-aulas`: histórico paginado.
- `GET /alunos/{alunoId}/planos`: contratações do aluno, ativas e encerradas, com a mesma ordenação total e determinística de `planosResumo`. A criação, edição e encerramento de contratações seguem a SPEC Financeiro.
- `GET /alunos/{alunoId}/inativacao/previa`: apresentar contagens de aulas futuras, cobranças pendentes canceláveis e cobranças pagas relacionadas; não altera dados.
- `POST /alunos/{alunoId}/inativacao`: executar inativação; retorno informa contagens efetivamente processadas. A operação revalida os dados dentro da transação.
- `POST /alunos/{alunoId}/reativacao`: reativar aluno sem recriar aulas ou reativar plano.
- `POST /alunos/{alunoId}/exportacao`: recebe confirmação de senha e retorna CSV.
- `GET /alunos/{alunoId}/anonimizacao/previa`: apresenta resumo dos dados pessoais a anonimizar e registros que serão preservados.
- `POST /alunos/{alunoId}/anonimizacao`: recebe senha e confirmação explícita para executar anonimização manual.

## 6. Validações e erros

- Nome, telefone e data de nascimento obrigatórios.
- Responsável obrigatório para menor de 18 anos.
- Datas civis em `YYYY-MM-DD`.
- Rejeitar propriedades desconhecidas.
- 404 para aluno inexistente ou de outro professor.
- 409 para conflitos de estado; 400 para validações.
- Problem Details RFC 9457.

## 7. Segurança e isolamento

- Todas as operações administrativas exigem sessão.
- Escopo de consulta sempre inclui professor da sessão.
- Não aceitar `professorId` em payload, query ou rota como autorização.
- CSV e anonimização exigem confirmação de senha conforme RF39/RF40.
- Evitar dados reais em logs, fixtures e exemplos.

## 8. Transações e dependências

- Cadastro/edição simples em transação do módulo.
- A anonimização RF40 é transação transversal coordenada em `application`: bloquear/revalidar o aluno e executar a limpeza do aluno, das observações das aulas e das descrições das cobranças, preservando os registros históricos. A ordem de locks deve respeitar as convenções globais já adotadas pelos fluxos de inativação (aluno → plano → aula → cobrança). Falha em qualquer etapa deve reverter a operação inteira.
- Inativação é operação transversal coordenada por `application`: aluno, agenda e financeiro devem confirmar ou reverter juntos.
- A ordem global de bloqueios nos fluxos afetados pela inativação é **Aluno → Plano → Aula → Cobrança**, preservando a convenção Plano → Aula → Cobrança.
- Módulo aluno não acessa Repositories de agenda/financeiro; a orquestração indivisível fica em `application`.
- Histórico consulta o Service público de agenda; não acessar Repository de agenda.
- Reativação altera somente estado do aluno.

## 9. Testes e critérios de aceite

- Menor sem responsável não pode ser salvo.
- Um professor não consulta, altera, exporta ou anonimiza aluno de outro professor (404).
- Inativação cancela exatamente aulas futuras e cobranças pendentes vinculadas; preserva cobranças pagas e outras cobranças pendentes.
- Falha em qualquer etapa da inativação reverte a operação inteira.
- Reativação não recria aulas nem reativa contratação encerrada.
- Histórico reflete aulas e status reais.
- Prévia de inativação não altera dados; a execução revalida contagens e vínculos.
- Listagem retorna `planosResumo` com uma entrada por contratação, incluindo ativas e encerradas; aluno sem contratação retorna array vazio; aluno com duas modalidades ativas retorna duas entradas `ATIVO`.
- Contratação encerrada permanece visível como `ENCERRADO` com `encerradoEm` preenchido e não é reativada por reativação do aluno.
- `planosResumo` e `modalidadeNome` permanecem após anonimização; apenas dados pessoais e textos livres são limpos.
- Exportação retorna CSV somente após confirmação de senha.
- Prévia de anonimização não altera dados; execução exige senha e confirmação explícita, preservando registros sujeitos à retenção e limpando observações de aulas e descrições de cobranças.
- Falha em qualquer limpeza transversal reverte todas as alterações; isolamento por professor é mantido e a operação repetida retorna 409.

## 10. Pendências

- A revisão legal final permanece pendente antes do lançamento público.


## Evolução aprovada — múltiplas modalidades por aluno (01/12/2026)

**Status:** decisão de domínio aprovada e implementada na V8.1/V9 (banco, backend, OpenAPI e frontend), com cobertura de testes. Registro histórico da decisão mantido abaixo.

- Um aluno pode manter contratações de modalidades diferentes simultaneamente (por exemplo, Violão e Piano). A regra é uma contratação ativa por combinação aluno–modalidade; não pode haver duas contratações ativas da mesma modalidade para o mesmo aluno.
- Cada contratação registra valor, duração e frequência efetivamente acordados; a modalidade oferece defaults editáveis antes da confirmação. Alterar defaults depois não modifica contratações existentes. Inativar o aluno encerra todas as contratações ativas e mantém as regras de cancelamento de aulas/cobranças e preservação do histórico criado após a migração.
- A listagem de alunos passa a expor `planosResumo` como coleção (uma entrada por contratação, ativas e encerradas) em vez do resumo singular. Aluno sem contratação retorna `planosResumo: []`; a ficha usa `GET /alunos/{alunoId}/planos` para a visão completa. Contratações encerradas permanecem no histórico e não são reativadas.
- A relação da contratação com a aula foi implementada no novo modelo, com `plano_id` obrigatório e coerência com `modalidade_id` garantida no banco. A aula recebe apenas `planoId` na criação; a modalidade é derivada da contratação e o vínculo não pode ser trocado por edição ou remarcação. Não haverá backfill: todos os registros atuais de negócio, inclusive usuários, professores, alunos, planos, aulas e cobranças, serão descartados conforme autorização registrada no plano de reestruturação e recriados depois.
