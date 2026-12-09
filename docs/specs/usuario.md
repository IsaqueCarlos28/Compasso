# SPEC — Usuário e autenticação

**Status:** consolidada; revisar quando houver mudança aprovada de comportamento ou contrato.  
**Módulo:** `usuario`  
**Rastreabilidade:** RF01–RF03, RF35–RF36, RF44, RF47; D-012; D-013; D-014; SDA-006; A10; A14.

## 1. Objetivo e responsabilidade

Responsável pela conta de acesso do professor, credenciais, autenticação, sessão, verificação de e-mail, recuperação de senha e registro de aceite dos documentos legais. O módulo não administra dados de negócio do professor, alunos ou agenda.

## 2. Funcionalidades do MVP

- Cadastro de professor/conta com e-mail e senha e dados iniciais necessários à criação do professor.
- Verificação obrigatória do e-mail por link antes de liberar acesso (D-013).
- Login, logout e consulta da identidade da sessão atual.
- Bloqueio após cinco tentativas consecutivas inválidas por 15 minutos, com resposta equivalente para e-mail existente e inexistente (RF01).
- Recuperação de senha por link de uso único e validade curta (RF02).
- Reenvio de recuperação respeitando espera de 45 segundos e limite de cinco por hora.
- Aceite dos Termos e da Política no primeiro acesso, com versão e data/hora (RF35).
- Exportação dos dados da conta em um único CSV após nova autenticação por senha (RF44), abrangendo professor/conta, alunos, planos de pagamento e financeiro.
  - Identificar o tipo de registro e preservar IDs/referências relacionais quando aplicável.
  - Não incluir agenda como conjunto independente, página pública, analytics ou aceites legais.
  - Não incluir credenciais, hashes de senha, tokens, cookies, sessões ou controles internos de segurança.
  - A operação é somente de leitura, não encerra a conta e não invalida a sessão.
- Encerramento de conta após exportação e confirmação explícita, coordenado com os módulos envolvidos (RF44), não como exclusão física simplista.

## 3. Regras de negócio

- Uma conta corresponde a um único professor (RN19).
- E-mail normalizado para minúsculas e único.
- Conta não verificada não pode iniciar sessão.
- D-013 substitui parcialmente D-012: confirmação por link é obrigatória e permanece o aviso de segurança ao dono do endereço quando há tentativa de cadastro de e-mail já existente.
- Respostas de cadastro, recuperação e reenvio não devem permitir enumeração de e-mails.
- Após cinco tentativas inválidas consecutivas, bloquear por 15 minutos. O contador deve ser reiniciado conforme o comportamento de autenticação bem-sucedida/expiração do bloqueio definido no RF01; não ampliar para bloqueios permanentes.
- Tokens de verificação e recuperação são de uso único, expiram e são armazenados de forma segura (hash conforme A14/A10). Nunca devolver token na resposta HTTP; entregar pelo e-mail.
- Senhas aceitas têm no mínimo 8 caracteres e no máximo 72 bytes em UTF-8, com ao menos uma letra e um dígito; não há exigência de caractere especial (decisão A1). O limite em bytes evita truncamento silencioso pelo BCrypt quando há caracteres multibyte.
- Tokens de verificação e de recuperação têm validade máxima de 1 hora (decisão A2). Emitir novo token do mesmo tipo invalida os pendentes.
- Reenvio de recuperação e de verificação: mínimo 45 segundos entre envios e máximo cinco por hora, por e-mail e tipo de token.
- Versões vigentes dos documentos legais são semeadas por migration (`termos_uso` e `politica_privacidade`, versão `1.0`, decisão B2); o aceite só é registrado para a versão vigente.
- Sessão stateful por cookie `JSESSIONID`, expiração por 30 minutos de inatividade, memória da instância (D-014, complementar à SDA-006). Logout invalida no servidor. Reinício encerra sessões.
- O login renova o token CSRF e devolve um novo cookie `XSRF-TOKEN`; o cliente deve usar esse novo par cookie/header nas operações mutáveis seguintes. O padrão double-submit não permite revogar server-side um cookie antigo, limitação aceita no MVP.
- A tabela física `SESSAO` permanece no schema por compatibilidade, mas não é consultada, gravada ou invalidada pela aplicação no MVP.
- Aceite registra versão e instante do servidor; cliente não escolhe timestamp.
- A opção “Não aceito: encerrar conta” direciona ao mesmo fluxo de encerramento, sem contornar exportação, reautenticação ou confirmação.
- `GET /auth/me` retorna somente id, email, emailVerificado e termosAceitos; dados do professor são consultados no módulo professor.
- JWT, refresh token, MFA e sessão distribuída não fazem parte do MVP.

### Exportação da conta (RF44)

- O escopo funcional do arquivo é restrito a professor/conta, alunos, planos de pagamento e financeiro.
- A exportação produz um único CSV, sem ZIP ou arquivos auxiliares. Cada linha representa um registro e identifica a categoria na coluna discriminadora `tipoRegistro`.
- A agenda completa não integra o escopo. Dados de aulas não são exportados como coleção independente; em `PAGAMENTO`, `aulaId` é preservado como referência relacional quando existir, sem criar quinta categoria.
- Página pública, analytics e aceites legais não integram o arquivo.
- Credenciais, hashes, tokens, cookies, sessões e controles internos de segurança nunca são exportáveis.
- A operação é exclusivamente de leitura: não altera registros, não encerra a conta e não invalida a sessão.
- A implementação deve consultar os módulos por Services públicos, com coordenação transversal em `application`; não acessar diretamente Repositories ou entidades internas de outros módulos.
- A consistência do conjunto exportado usa transação `REPEATABLE_READ`, read-only. A implementação foi validada com PostgreSQL 17.11/Testcontainers: os Services envolvidos participam da mesma transação física e do mesmo snapshot, em modo read-only, sem `REQUIRES_NEW`, conexão independente, execução assíncrona ou escrita. O CSV deve ser integralmente coletado e serializado antes do início da resposta HTTP; falha nessa etapa não deve iniciar o download. Interrupções de transporte após o início da resposta podem resultar em download incompleto no cliente.
- A exportação deve permanecer acessível com aceite legal pendente, conforme RF35/RF44.

#### Contrato do CSV

- **Arquivo único:** um CSV por solicitação, codificado em UTF-8 com BOM (`EF BB BF`).
- **Delimitador e terminador:** vírgula (`,`, U+002C) como delimitador; CRLF (`\r\n`) como terminador de registro, incluindo a última linha.
- **Escaping:** RFC 4180 para aspas, vírgulas e quebras de linha. Campos que contenham delimitador, aspas, CR ou LF devem ser delimitados por aspas; aspas internas são dobradas (`""`).
- **Cabeçalho:** primeira linha obrigatória, com nomes em `camelCase`, ordem fixa e estável. O consumidor não deve inferir colunas por posição fora do contrato documentado.
- **Nulos:** campo vazio. Não usar `null`, `N/A` ou sentinelas textuais.
- **Booleanos:** `true` ou `false`, em minúsculas.
- **Enums:** usar os nomes canônicos dos enums Java, em maiúsculas, confirmados nas declarações atuais (`PeriodicidadePlano`: `MENSAL`, `POR_AULA`; `CobrancaStatus`: `PENDENTE`, `PAGO`, `CANCELADO`). O CSV representa os valores canônicos do domínio, não necessariamente a convenção textual usada no armazenamento SQL (por exemplo, `mensal`/`pendente` no banco).
- **Datas civis:** `YYYY-MM-DD`, sem conversão de fuso.
- **Instantes (`timestamptz`):** ISO 8601 em UTC, com fração de segundo opcional emitida quando necessária para preservar a precisão do instante armazenado, e sufixo `Z` (`YYYY-MM-DDTHH:mm:ss[.fração]Z`; ex.: `2026-11-20T12:00:00Z`, `2026-11-20T12:00:00.123456Z`). O instante é preservado; a representação exportada é normalizada para UTC. O offset original de entrada não é preservado, pois `timestamptz` no PostgreSQL representa um instante, não o offset original. Não impor precisão fixa de segundos, nem arredondar ou truncar frações de segundo. Como referência de implementação futura, `DateTimeFormatter.ISO_INSTANT` é compatível com essa representação variável.
- **Valores monetários:** decimal textual com ponto como separador decimal e exatamente duas casas (`0.00`, `120.50`). Não usar separador de milhar, vírgula decimal ou notação científica.
- **Campos não aplicáveis:** vazios para o `tipoRegistro` da linha.

#### Tipos de registro

| tipoRegistro | Categoria | Regra |
|---|---|---|
| `PROFESSOR_CONTA` | Professor/conta | Exatamente um registro para o titular autenticado. Inclui dados cadastrais do professor e e-mail de acesso da conta. Não inclui conteúdo editorial da página pública, credenciais, tokens, sessões ou controles internos de segurança. |
| `ALUNO` | Alunos | Um registro por aluno do professor, independentemente de estar ativo, inativo ou anonimizado. Aluno anonimizado exporta apenas identificadores, estado e timestamps remanescentes; campos pessoais removidos ficam vazios. A exportação preserva o histórico e as referências relacionais, sem reconstruir dados pessoais nem reverter ou modificar a anonimização. |
| `PLANO_PAGAMENTO` | Planos de pagamento | Um registro por plano do professor, ativo ou encerrado. O estado é derivável por `encerradoEm` (vazio = ativo; preenchido = encerrado); não criar coluna persistida artificial. |
| `PAGAMENTO` | Financeiro | Um registro por cobrança do professor, incluindo `PENDENTE`, `PAGO` e `CANCELADO`. Exporta o status persistido; não exportar situação derivada de atraso. Preserva `aulaId` quando existir. |

#### Cabeçalho e ordem fixa

```csv
tipoRegistro,professorId,usuarioId,alunoId,planoId,cobrancaId,aulaId,nome,razaoSocial,cnpj,emailAcesso,emailContato,telefoneContato,instagramUrl,telefone,email,dataNascimento,observacoes,responsavelNome,responsavelContato,responsavelInformadoEm,ativo,inativadoEm,anonimizadoEm,periodicidade,valor,diaVencimento,prazoVencimentoDias,inicioEm,encerradoEm,vencimentoEm,periodoInicio,periodoFim,dataPagamento,status,formaPagamento,descricao,criadoEm,atualizadoEm
```

#### Matriz de rastreabilidade de campos

| Coluna CSV | Origem Java | Coluna SQL | Tipo | Nullable | Regra de conversão | Justificativa / aplicabilidade |
|---|---|---|---|---|---|---|
| `tipoRegistro` | Constante do exportador RF44 | — | string | Não | Valor fixo por categoria: `PROFESSOR_CONTA`, `ALUNO`, `PLANO_PAGAMENTO`, `PAGAMENTO`. | Discriminador obrigatório do CSV único. |
| `professorId` | `Professor.id` / `Aluno.professorId` / `PlanoPagamento.professorId` / `Cobranca.professorId` | `professor.id_professor` / `aluno.professor_id` / `plano_pagamento.professor_id` / `pagamento.professor_id` | UUID | Não | `UUID.toString()`. | Identifica o titular e permite isolamento/auditoria do registro. |
| `usuarioId` | `Professor.idUsuario` | `professor.id_usuario` | UUID | Não em `PROFESSOR_CONTA`; vazio nos demais | `UUID.toString()`. | Vínculo conta-professor; não exporta outros campos internos de `USUARIO`. |
| `alunoId` | `Aluno.id` / `PlanoPagamento.alunoId` / `Cobranca.alunoId` | `aluno.id_aluno` / `plano_pagamento.aluno_id` / `pagamento.aluno_id` | UUID | Não em `ALUNO`, `PLANO_PAGAMENTO`, `PAGAMENTO`; vazio em `PROFESSOR_CONTA` | `UUID.toString()`. | Referência relacional entre aluno, plano e cobrança. |
| `planoId` | `PlanoPagamento.id` / `Cobranca.planoId` | `plano_pagamento.id_plano` / `pagamento.plano_id` | UUID | Não em `PLANO_PAGAMENTO`, `PAGAMENTO`; vazio nos demais | `UUID.toString()`. | Referência relacional entre plano e cobrança. |
| `cobrancaId` | `Cobranca.id` | `pagamento.id_pagamento` | UUID | Não em `PAGAMENTO`; vazio nos demais | `UUID.toString()`. | Identificador da cobrança financeira. |
| `aulaId` | `Cobranca.aulaId` | `pagamento.aula_id` | UUID | Sim | `UUID.toString()` ou vazio. | Referência relacional preservada; não exporta entidade `AULA`. |
| `nome` | `Professor.nome` / `Aluno.nome` | `professor.nome` / `aluno.nome` | string | Não em `PROFESSOR_CONTA` e `ALUNO`; vazio nos demais | Texto como persistido; aplicar neutralização CSV apenas na representação exportada. | Nome do titular ou do aluno; em aluno anonimizado permanece `Aluno anonimizado`. |
| `razaoSocial` | `Professor.razaoSocial` | `professor.razao_social` | string | Não em `PROFESSOR_CONTA`; vazio nos demais | Texto como persistido. | Dado cadastral do titular. |
| `cnpj` | `Professor.cnpj` | `professor.cnpj` | char(14) | Não em `PROFESSOR_CONTA`; vazio nos demais | Texto de 14 caracteres, sem máscara. | Identificador cadastral do titular. |
| `emailAcesso` | `Usuario.email` | `usuario.email` | string | Não em `PROFESSOR_CONTA`; vazio nos demais | Texto normalizado como persistido. | E-mail de acesso da conta, distinto dos canais de contato do professor. |
| `emailContato` | `Professor.emailContato` | `professor.email_contato` | string | Sim | Texto ou vazio. | Canal público de contato armazenado em `PROFESSOR`; não é conteúdo editorial da página pública. |
| `telefoneContato` | `Professor.telefoneContato` | `professor.telefone_contato` | string | Sim | Texto ou vazio. | Canal público de contato armazenado em `PROFESSOR`. |
| `instagramUrl` | `Professor.instagramUrl` | `professor.instagram_url` | string | Sim | Texto ou vazio. | Canal público de contato armazenado em `PROFESSOR`. |
| `telefone` | `Aluno.telefone` | `aluno.telefone` | string | Sim | Texto ou vazio. | Dado cadastral do aluno; vazio após anonimização. |
| `email` | `Aluno.email` | `aluno.email` | string | Sim | Texto ou vazio. | E-mail cadastral do aluno; vazio após anonimização. |
| `dataNascimento` | `Aluno.dataNascimento` | `aluno.data_nascimento` | date | Sim | `YYYY-MM-DD` ou vazio. | Dado cadastral do aluno; vazio após anonimização. |
| `observacoes` | `Aluno.observacoes` | `aluno.observacoes` | text | Sim | Texto ou vazio; neutralização CSV na exportação. | Observação cadastral do aluno; vazia após anonimização. |
| `responsavelNome` | `Aluno.responsavelNome` | `aluno.responsavel_nome` | string | Sim | Texto ou vazio. | Dado de responsável legal; vazio após anonimização. |
| `responsavelContato` | `Aluno.responsavelContato` | `aluno.responsavel_contato` | string | Sim | Texto ou vazio. | Contato do responsável legal; vazio após anonimização. |
| `responsavelInformadoEm` | `Aluno.responsavelInformadoEm` | `aluno.responsavel_informado_em` | timestamptz | Sim | ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss[.fração]Z`) ou vazio. | Marco temporal do responsável informado; vazio após anonimização. |
| `ativo` | `Aluno.ativo` | `aluno.ativo` | boolean | Não em `ALUNO`; vazio nos demais | `true`/`false`. | Estado cadastral atual do aluno. |
| `inativadoEm` | `Aluno.inativadoEm` | `aluno.inativado_em` | timestamptz | Sim | ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss[.fração]Z`) ou vazio. | Data de inativação; preservada quando existente. |
| `anonimizadoEm` | `Aluno.anonimizadoEm` | `aluno.anonimizado_em` | timestamptz | Sim | ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss[.fração]Z`) ou vazio. | Indica anonimização; exporta o estado remanescente. |
| `periodicidade` | `PlanoPagamento.periodicidade` | `plano_pagamento.periodicidade` | enum | Não em `PLANO_PAGAMENTO`; vazio nos demais | `MENSAL` ou `POR_AULA`, a partir de `PeriodicidadePlano`. | Configuração do plano. |
| `valor` | `PlanoPagamento.valor` / `Cobranca.valor` | `plano_pagamento.valor` / `pagamento.valor` | numeric(10,2) | Não em `PLANO_PAGAMENTO` e `PAGAMENTO`; vazio nos demais | Decimal textual com ponto e duas casas. | Valor contratual da cobrança/plano. |
| `diaVencimento` | `PlanoPagamento.diaVencimento` | `plano_pagamento.dia_vencimento` | smallint | Sim | Inteiro textual ou vazio. | Aplicável a plano mensal. |
| `prazoVencimentoDias` | `PlanoPagamento.prazoVencimentoDias` | `plano_pagamento.prazo_vencimento_dias` | smallint | Sim | Inteiro textual ou vazio. | Aplicável a plano por aula. |
| `inicioEm` | `PlanoPagamento.inicioEm` | `plano_pagamento.inicio_em` | date | Não em `PLANO_PAGAMENTO`; vazio nos demais | `YYYY-MM-DD`. | Início do plano. |
| `encerradoEm` | `PlanoPagamento.encerradoEm` | `plano_pagamento.encerrado_em` | date | Sim | `YYYY-MM-DD` ou vazio. | Encerramento do plano; vazio indica plano ativo. |
| `vencimentoEm` | `Cobranca.vencimentoEm` | `pagamento.vencimento_em` | date | Não em `PAGAMENTO`; vazio nos demais | `YYYY-MM-DD`. | Vencimento da cobrança. |
| `periodoInicio` | `Cobranca.periodoInicio` | `pagamento.periodo_inicio` | date | Não em `PAGAMENTO`; vazio nos demais | `YYYY-MM-DD`. | Início do período de referência. |
| `periodoFim` | `Cobranca.periodoFim` | `pagamento.periodo_fim` | date | Não em `PAGAMENTO`; vazio nos demais | `YYYY-MM-DD`. | Fim do período de referência. |
| `dataPagamento` | `Cobranca.dataPagamento` | `pagamento.data_pagamento` | date | Sim | `YYYY-MM-DD` ou vazio. | Data de recebimento; vazia para pendente/cancelada. |
| `status` | `Cobranca.status` | `pagamento.status` | enum | Não em `PAGAMENTO`; vazio nos demais | `PENDENTE`, `PAGO` ou `CANCELADO`, a partir de `CobrancaStatus`. | Status persistido da cobrança; não usar `em_atraso` derivado. |
| `formaPagamento` | `Cobranca.formaPagamento` | `pagamento.forma_pagamento` | string | Sim | Texto ou vazio. | Forma registrada no pagamento/baixa. |
| `descricao` | `Cobranca.descricao` | `pagamento.descricao` | string | Sim | Texto ou vazio; neutralização CSV na exportação. | Descrição textual; pode ter sido limpa pela RF40, inclusive em cobranças canceladas. |
| `criadoEm` | `Professor.criadoEm` / `Aluno.criadoEm` / `PlanoPagamento.criadoEm` / `Cobranca.criadoEm` | `professor.criado_em` / `aluno.criado_em` / `plano_pagamento.criado_em` / `pagamento.criado_em` | timestamptz | Não | ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss[.fração]Z`). | Timestamp de criação do registro exportado. |
| `atualizadoEm` | `Professor.atualizadoEm` / `Aluno.atualizadoEm` / `PlanoPagamento.atualizadoEm` / `Cobranca.atualizadoEm` | `professor.atualizado_em` / `aluno.atualizado_em` / `plano_pagamento.atualizado_em` / `pagamento.atualizado_em` | timestamptz | Não | ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss[.fração]Z`). | Timestamp da última atualização do registro exportado. |

#### Campos explicitamente excluídos

| Origem | Campo | Motivo |
|---|---|---|
| `USUARIO` | `senha_hash` | Credencial secreta. |
| `USUARIO` | `tentativas_login`, `bloqueado_ate` | Controle interno de segurança. |
| `USUARIO` | `ativo`, `email_verificado_em`, `ultimo_acesso_em`, `encerramento_solicitado_em`, `encerrada_em` | Estado/controle interno de conta; não incluir automaticamente sem justificativa funcional para o escopo de portabilidade aprovado. |
| `SESSAO` / segurança web | cookies, CSRF, sessões, tokens | Controles internos de segurança e autenticação. |
| `TOKEN_CONTA`, `ACEITE_DOCUMENTO_LEGAL` | tokens e aceites | Fora do escopo aprovado; tokens são sensíveis. |
| `PERFIL_PUBLICO`, `MODALIDADE_AULA` pública, analytics | conteúdo editorial/publicação/indicadores | Fora do escopo aprovado. |
| `AULA` | registros de aula | Agenda não é categoria independente; apenas `PAGAMENTO.aulaId` é preservado como referência. |

#### Exemplo sintático (dados fictícios)

```csv
tipoRegistro,professorId,usuarioId,alunoId,planoId,cobrancaId,aulaId,nome,razaoSocial,cnpj,emailAcesso,emailContato,telefoneContato,instagramUrl,telefone,email,dataNascimento,observacoes,responsavelNome,responsavelContato,responsavelInformadoEm,ativo,inativadoEm,anonimizadoEm,periodicidade,valor,diaVencimento,prazoVencimentoDias,inicioEm,encerradoEm,vencimentoEm,periodoInicio,periodoFim,dataPagamento,status,formaPagamento,descricao,criadoEm,atualizadoEm
PROFESSOR_CONTA,019b9f2d-0000-7000-8000-000000000001,019b9f2d-0000-7000-8000-000000000002,,,,,Maria Silva,Escola Exemplo LTDA,12345678000195,maria@exemplo.test,contato@exemplo.test,11999990000,https://instagram.com/exemplo,,,,,,,,,,,,,,,,,,,,,,,,2026-01-10T12:00:00Z,2026-11-20T12:00:00Z
ALUNO,019b9f2d-0000-7000-8000-000000000001,,019b9f2d-0000-7000-8000-000000000003,,,,Aluno Exemplo,,,,,,,11988887777,aluno@exemplo.test,2010-05-20,"Observacao com virgula, sem formula",,,,true,,,,,,,,,,,,,,,,2026-02-01T12:00:00Z,2026-11-20T12:00:00Z
PLANO_PAGAMENTO,019b9f2d-0000-7000-8000-000000000001,,019b9f2d-0000-7000-8000-000000000003,019b9f2d-0000-7000-8000-000000000004,,,,,,,,,,,,,,,,,,,,MENSAL,150.00,5,,2026-03-01,,,,,,,,,2026-03-01T12:00:00Z,2026-11-20T12:00:00Z
PAGAMENTO,019b9f2d-0000-7000-8000-000000000001,,019b9f2d-0000-7000-8000-000000000003,019b9f2d-0000-7000-8000-000000000004,019b9f2d-0000-7000-8000-000000000005,019b9f2d-0000-7000-8000-000000000006,,,,,,,,,,,,,,,,,,,150.00,,,,,2026-11-10,2026-11-10,2026-11-10,2026-11-10,PAGO,PIX,Mensalidade,2026-11-01T12:00:00Z,2026-11-10T12:00:00Z
```

Exemplo validado programaticamente com parser CSV compatível com RFC 4180 (`csv` Python, `QUOTE_MINIMAL`): cabeçalho com 39 colunas; os 4 registros (`PROFESSOR_CONTA`, `ALUNO`, `PLANO_PAGAMENTO`, `PAGAMENTO`) possuem 39 campos cada; CRLF presente; aspas/vírgula no campo `observacoes` escapadas corretamente. Na implementação, campos vazios devem ser emitidos sem espaço e a neutralização de fórmula deve ser aplicada antes do escaping RFC 4180.

#### CSV Injection e compatibilidade com planilhas

- RFC 4180 é obrigatório para estruturação e escaping do CSV, mas **não** deve ser apresentado como proteção contra execução de fórmulas em planilhas.
- A neutralização deve ocorrer **apenas na representação exportada**, sem alterar dados persistidos.

**Critérios obrigatórios para implementação (2.6.2):**

1. **Ordem:** aplicar neutralização antes do escaping RFC 4180.
2. **Escopo de inspeção:** inspecionar valores textuais potencialmente perigosos, considerando espaços e caracteres de controle no início do conteúdo; avaliar prefixos perigosos `=`, `+`, `-`, `@` e tabulação (`\t`), além de quebras de linha e controles Unicode relevantes que possam ser interpretados por planilhas.
3. **Campos canônicos tipados:** preservar UUIDs, booleanos, datas civis, instantes UTC, enums canônicos e valores monetários quando emitidos no formato canônico definido por esta SPEC; não aplicar prefixo que altere sua semântica canônica.
4. **Sem mutação persistida:** a neutralização não pode alterar valores armazenados no banco nem o comportamento de outros fluxos.
5. **Testes automatizados:** cobrir entradas maliciosas e entradas legítimas, incluindo acentos, aspas, vírgulas, quebras de linha, nulos, valores monetários, datas, enums, UUIDs e fórmulas.
6. **Validação manual:** abrir arquivos gerados no Excel e no LibreOffice durante a implementação e registrar o resultado.

**Limitações:** não existe garantia absoluta contra todos os vetores específicos de todos os produtos de planilha. O apóstrofo ou qualquer outro prefixo/técnica **não** deve ser documentado como proteção universal. A escolha técnica final da regra de neutralização (lista exata de gatilhos, tratamento de controles Unicode e forma de preservação de campos canônicos) deve ser validada na implementação da Fase 2.6.2; se a validação indicar risco ou incompatibilidade, a decisão deve ser registrada explicitamente antes de concluir a etapa.

#### Consistência transacional e falha

- A exportação deve executar em transação read-only com isolamento `REPEATABLE_READ`. A implementação foi validada com PostgreSQL 17.11/Testcontainers: os Services envolvidos participam da mesma transação física e do mesmo snapshot, em modo read-only, sem `REQUIRES_NEW`, conexão independente, execução assíncrona ou escrita.
- Todos os Services de leitura usados pela coleta (`professor`, `usuario`, `aluno`, `financeiro`) devem participar da mesma transação física e snapshot.
- Não usar `REQUIRES_NEW`, conexões independentes, leitura fora da transação ou montagem assíncrona que quebre o snapshot.
- O CSV deve ser integralmente coletado e serializado antes do início da resposta HTTP. Falhas de validação de senha, consulta ou serialização devem impedir o início do download e retornar erro, sem iniciar resposta de arquivo parcialmente produzido. Interrupções de rede, desconexão do cliente ou falhas de transporte após o início da resposta HTTP podem resultar em download incompleto; não é tecnicamente possível garantir entrega integral de todos os bytes ao cliente nessa situação.
- A operação não altera dados, não dispara efeitos colaterais e não depende de estado mutável além da sessão autenticada e da senha confirmada.

#### HTTP e metadados

- Endpoint: `POST /account/exportacao` (inalterado).
- Autenticação: sessão autenticada + reautenticação por senha no corpo (`senha`).
- Resposta de sucesso: `200` com `Content-Type: text/csv; charset=UTF-8`.
- `Content-Disposition`: `attachment; filename="compasso-exportacao-conta-<AAAAMMDD>.csv"`, onde `<AAAAMMDD>` é a data civil no fuso `America/Sao_Paulo` no momento da exportação. O nome do arquivo não deve incluir dados pessoais.
- A exportação permanece disponível com aceite legal pendente.

### Encerramento da conta (RF44; decisão D-016)

O encerramento é uma operação transversal, iniciada após a exportação CSV ser oferecida e o professor confirmar explicitamente a operação com nova autenticação por senha. A opção “Não aceito: encerrar conta” utiliza exatamente este fluxo e permanece disponível mesmo com aceite legal pendente.

#### Destinação dos dados dos alunos

- Todos os alunos que ainda possuam dados pessoais identificáveis são anonimizados imediatamente no encerramento da conta, estejam ativos ou inativos.
- Para cada aluno ativo, aplicar primeiro os efeitos da inativação previstos no RF15: cancelar aulas futuras, cancelar as cobranças pendentes vinculadas a essas aulas e encerrar o plano de pagamento. Preservar cobranças pagas e demais cobranças conforme as regras do RF15.
- Para alunos já inativos, não repetir os efeitos de inativação; executar a anonimização dos dados pessoais remanescentes.
- Alunos já anonimizados permanecem anonimizados; não tentar reconstruir dados pessoais.
- Remover dados pessoais do aluno e textos livres identificáveis de aulas/cobranças. Preservar somente registros históricos e financeiros mínimos e referências necessárias, sem identificação do aluno, conforme a política de retenção.
- O prazo de 2 anos para dados cadastrais e histórico identificáveis é um limite máximo de conservação, contado da inativação do aluno; não obriga a manter dados pessoais durante todo o período e não impede anonimização antecipada.
- Registros financeiros mínimos permanecem sem identificação por 5 anos, contados da confirmação efetiva do pagamento para cobranças pagas e do cancelamento para cobranças canceladas, quando sua conservação ainda for justificada. Cobranças pendentes não iniciam automaticamente esse prazo enquanto permanecerem pendentes: preserva-se apenas o necessário para representar a obrigação; após liquidação ou cancelamento, aplica-se o marco correspondente. Os prazos são política do produto, não afirmação de obrigação legal universal.

#### Destinação dos demais dados e efeitos da operação

- Despublicar o perfil público e remover seu conteúdo público.
- Remover todos os tokens de conta vinculados ao usuário.
- Anonimizar/remover imediatamente os dados cadastrais do professor (nome, razão social, CNPJ, telefone e demais dados pessoais). Capturar o endereço de e-mail original em memória antes da anonimização. Substituir o e-mail persistido por um endereço técnico anonimizado dentro da transação principal, antes do commit. Após o commit, tentar enviar a confirmação ao endereço capturado em memória. A tentativa de envio deve ser independente da invalidação das sessões: falha em uma ação pós-commit não pode impedir a tentativa da outra. O e-mail original não deve permanecer no banco durante o callback pós-commit; falhas de invalidação ou de envio não revertem o encerramento. Remover também hash de senha e demais credenciais. O registro técnico mínimo da conta pode permanecer apenas para sustentar referências internas, sem PII e definitivamente bloqueado para autenticação.
- Dos aceites legais, preservar somente evidência mínima não identificável: versão do documento e data/hora do aceite. Não preservar IP, user-agent ou outro identificador pessoal/técnico sem justificativa específica.
- Registrar sessões autenticadas no SessionRegistry, integrado ao ciclo de autenticação do Spring Security, e invalidar todas as sessões do usuário, inclusive a atual. A resposta do encerramento também expira o cookie da sessão corrente. A implementação em memória atende a uma única instância; não introduzir Redis/Spring Session distribuído no MVP. Se a aplicação passar a operar com múltiplas instâncias, a estratégia deverá ser revista antes desse deploy.
- Bloquear definitivamente a autenticação da conta encerrada.
- Executar as mutações de domínio em uma única transação. Se qualquer etapa transacional falhar, realizar rollback integral e não deixar a conta parcialmente encerrada.
- Solicitar o e-mail de confirmação somente após o commit. Falha do provedor de e-mail não deve reverter o encerramento já confirmado.
- A resposta HTTP permanece `204 No Content`; o cliente não deve depender de um relatório individualizado de cada registro tratado. A tela final apresenta a política geral de destinação dos dados.


#### Destinação do professor, aceites e retenção financeira — decisões aprovadas em 23/11/2026

- Dados cadastrais do professor (nome, razão social, CNPJ, telefone e demais PII): anonimização/remoção imediata no encerramento.
- Capturar o endereço de e-mail original em memória antes da anonimização. Substituir o e-mail persistido por um endereço técnico anonimizado dentro da transação principal, antes do commit. Após o commit, tentar enviar a confirmação ao endereço capturado em memória. A tentativa de envio deve ser independente da invalidação das sessões: falha em uma ação pós-commit não pode impedir a tentativa da outra. O e-mail original não deve permanecer no banco durante o callback pós-commit; falhas de invalidação ou de envio não revertem o encerramento. Remover hash de senha e demais credenciais. Um registro técnico mínimo sem PII pode permanecer apenas para referências internas e deve ficar definitivamente bloqueado para autenticação.
- Aceites legais: preservar apenas versão do documento e data/hora do aceite, como evidência mínima não identificável. Não preservar IP, user-agent ou identificadores adicionais sem justificativa específica.
- Retenção financeira de 5 anos: cobranças pagas contam da confirmação efetiva do pagamento; cobranças canceladas contam do cancelamento, quando a conservação ainda for justificada; cobranças pendentes não iniciam automaticamente o prazo enquanto pendentes, devendo ser mantido apenas o necessário para representar a obrigação. Após liquidação ou cancelamento, aplica-se o marco correspondente.
- Os prazos acima são política do produto para o MVP e não devem ser descritos como prazos legais universais.
- Sessões: utilizar SessionRegistry integrado ao ciclo de autenticação do Spring Security para registrar e invalidar todas as sessões autenticadas, inclusive a atual. Expirar o cookie da resposta corrente. A solução em memória é válida para uma única instância; eventual implantação multi-instância exige revisão arquitetural, sem antecipar Redis/Spring Session distribuído no MVP.

## 4. Modelo e persistência

Referência A14 v3.5:
- `USUARIO`: credenciais e estado da conta, `email_verificado_em`, tentativas/bloqueio e datas de encerramento.
- `TOKEN_CONTA`: tokens de verificação e recuperação.
- `VERSAO_DOCUMENTO_LEGAL` e `ACEITE_DOCUMENTO_LEGAL`: versões e aceites.
- `SESSAO` é tabela legada e não é utilizada pela aplicação no MVP. Não persistir a sessão HTTP nela.

Não criar tabela de sessão alternativa nem guardar tokens em texto puro.

## 5. API

Contrato oficial em `docs/api/openapi.yaml`:
- `POST /auth/register`
- `POST /auth/verify-email`
- `POST /auth/verification/resend`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`
- `POST /auth/password-recovery`
- `POST /auth/password-recovery/confirm`
- `POST /account/exportacao`: exportação CSV após confirmação da senha.
- `POST /account/encerramento`: encerramento após nova autenticação e confirmação explícita.
- `POST /legal/acceptances`

Cadastro, verificação, login e recuperação são públicos; `logout`, `me`, exportação, encerramento e aceite exigem sessão. Exportação e encerramento devem continuar acessíveis mesmo quando o aceite legal estiver pendente, pois fazem parte da opção de recusa prevista no RF35. A exportação não encerra a conta; o encerramento invalida a sessão e solicita e-mail de confirmação após concluir a operação. CSRF permanece habilitado para operações mutáveis, inclusive login/logout conforme a configuração Spring Security adotada. Não inventar endpoint para expor token ou credenciais.

## 6. Validações e erros

- E-mail válido, até 254 caracteres e normalizado.
- Senha nunca retornada; aplicar hash seguro.
- Token inválido, expirado ou já usado gera erro de domínio sem revelar dados sensíveis.
- Falha de login usa mensagem genérica e não revela se e-mail existe.
- Usar Problem Details RFC 9457 e códigos estáveis.
- Códigos já publicados estão catalogados em `docs/api/README.md`; não renomear código publicado, apenas adicionar novos.
- 401 para sessão ausente/expirada; 403 para conta ainda não verificada ou operação proibida, sem vazar detalhes.
- 429 apenas para limites específicos aprovados.

## 7. Segurança e isolamento

- `JSESSIONID` HttpOnly; CSRF com `XSRF-TOKEN` e `X-XSRF-TOKEN`.
- CORS com origens explícitas e credentials. Na homologação hospedada de 01/12/2026, o cookie de sessão foi observado com `SameSite=Lax` e `Secure=true` em HTTPS; não há evidência documental de configuração explícita de `Domain`. Revalidar os atributos se a topologia mudar.
- Tokens não aparecem em logs, respostas ou mensagens de erro.
- Não registrar senhas, cookies, conteúdo de autenticação ou dados pessoais desnecessários.
- Cadastro de e-mail já existente deve disparar aviso ao titular, conforme D-013, sem revelar a existência na resposta ao solicitante.

## 8. Transações e dependências

- Cadastro coordenado com módulo professor: conta e perfil inicial devem ser persistidos atomicamente; envio de e-mail somente após commit via `EmailSender`.
- Persistir token antes do envio. Falha no envio não desfaz a persistência; usuário pode solicitar reenvio.
- Aceite legal é persistido em transação própria.
- Exportação da conta exige reautenticação por senha e não altera estado. O caso de uso transversal deve orquestrar somente os dados do escopo RF44 aprovado, por Services públicos, em modo read-only.
- Encerramento exige reautenticação por senha e confirmação explícita; é caso transversal coordenado em `application`. Cada módulo mantém sua responsabilidade de anonimização/retensão. Ao concluir, invalidar a sessão e enviar e-mail de confirmação após o commit.
- `usuario` não depende de módulos de negócio. Não criar dependência de professor para autenticar; a coordenação de cadastro ocorre por application.

## 9. Testes e critérios de aceite

- Conta não verificada não autentica; após token válido, autentica.
- Token expirado/reutilizado não confirma e-mail nem redefine senha.
- Cadastro e recuperação não revelam existência de e-mail.
- Cinco falhas geram bloqueio por 15 minutos, independentemente da existência da conta.
- Reenvio de recuperação aplica 45 segundos e cinco por hora.
- Logout invalida sessão; sessão expira após 30 minutos inativa.
- Reinício da aplicação encerra sessões.
- `/auth/me` não retorna dados completos de professor.
- Exportação da conta exige senha e retorna um único CSV contendo professor/conta, alunos, planos de pagamento e financeiro; não inclui agenda independente, página pública, analytics, aceites legais ou dados de segurança; não encerra a conta nem invalida a sessão.
- Encerramento exige senha e confirmação, invalida a sessão e envia confirmação por e-mail após a conclusão.
- Aceite registra versão e timestamp gerado pelo servidor.
- Enquanto o aceite estiver pendente, bloquear as demais funções administrativas, mantendo disponíveis leitura dos documentos, logout, exportação da conta e encerramento pelo fluxo “Não aceito: encerrar conta”.
- Testar CSRF, CORS e acesso sem sessão.

## 10. Pendências

- Templates definitivos dos e-mails transacionais: `EmailsDeConta` ainda fornece mensagens mínimas em texto puro. Os adaptadores NoOp, Resend e SMTP estão implementados; a entrega real por Gmail/SMTP com credenciais do ambiente ainda precisa de validação operacional.
- Política final de SameSite/origens quando a topologia de hospedagem for definida.
- Detalhe de UX para token inválido/expirado, sem alterar a segurança definida.
- Expiração por 30 minutos de inatividade ainda não tem teste automatizado de tempo; validar quando houver estratégia de teste com relógio controlado.
- Bloqueio de login e limites de reenvio usam estado em memória, compatível apenas com a instância única do MVP; qualquer escala horizontal exige nova decisão.
