# Backend — Compasso API

> Para instruções completas de preparação do ambiente, execução pelo terminal e uso em Windows sem acesso de administrador, consulte o [guia de Setup Local](../docs/SETUP.md).

API REST do projeto Compasso, construída com Java 21 e Spring Boot 4.1.2.

## Requisitos

- Git.
- JDK 21.
- Acesso autorizado ao projeto Supabase de desenvolvimento.
- IDE compatível com Java (recomendada, mas não obrigatória).

O repositório inclui Maven Wrapper 3.3.4 e utiliza a distribuição Maven 3.9.9. **Não é necessário instalar Maven globalmente.** Os comandos abaixo usam sempre o Wrapper. Ele baixa a distribuição Maven na primeira execução.

> **Importante:** Maven Wrapper elimina a necessidade de instalar Maven na máquina, mas não substitui o JDK. Java 21 precisa estar instalado e disponível para a IDE/terminal. No IntelliJ, confira o Project SDK e o JRE usado pelo Maven Runner.

## Configuração do ambiente

O arquivo `backend/.env.enc` contém o ambiente de desenvolvimento criptografado com [age](https://age-encryption.org/) e **é versionado no Git** para que alterações nas variáveis sejam distribuídas junto com o código. O arquivo `.env` em texto puro nunca é versionado. A senha do arquivo criptografado não fica no repositório: compartilhe-a com integrantes autorizados por um canal separado.

### Preparação feita pela pessoa responsável

1. Mantenha o arquivo `.env` local em `backend/.env`, criado a partir de `.env.example`.
2. Instale o [age](https://age-encryption.org/) e o PowerShell 7 (`pwsh`).
3. Execute, a partir da raiz do repositório:

   ```powershell
   pwsh -File .\backend\scripts\encrypt-env.ps1
   ```

4. Informe uma senha forte quando o age solicitar. O age pedirá a confirmação.
5. Revise o arquivo gerado e faça commit de `backend/.env.enc` na branch de trabalho. Compartilhe a senha com os integrantes autorizados por um canal diferente do Git.

O script não sobrescreve um `.env.enc` existente. Para atualizar o ambiente, edite o `.env` local, remova a versão criptografada anterior, execute novamente o script e versione o novo `backend/.env.enc`. Assim, as mudanças de configuração acompanham o histórico do projeto sem expor os valores em texto puro.

### Configuração feita por cada integrante

1. Instale JDK 21, PowerShell 7 e [age](https://age-encryption.org/). Docker só é necessário para os testes de integração.
2. Atualize sua branch e confirme que `backend/.env.enc` está presente no repositório.
3. Execute na raiz do repositório:

   ```powershell
   pwsh -File .\backend\scripts\run-with-encrypted-env.ps1
   ```

4. Digite a senha quando o age solicitar. A aplicação será iniciada pelo Maven Wrapper.

O script descriptografa o conteúdo em memória e injeta no processo as variáveis com nomes válidos encontradas no arquivo, sem exigir alteração do script quando novas configurações forem adicionadas. Variáveis reservadas do sistema operacional, como `PATH`, `JAVA_HOME` e `TEMP`, são rejeitadas. **Ele não cria um arquivo `.env` em texto puro.** Ao encerrar a aplicação, restaura as variáveis de ambiente anteriores do processo PowerShell.

**Limite de segurança importante:** isso evita deixar uma cópia em texto puro no diretório do projeto, mas não cria isolamento contra processos executados com as mesmas permissões do usuário. Enquanto a aplicação estiver em execução, processos com acesso equivalente podem, dependendo do sistema, inspecionar variáveis de ambiente ou memória. Portanto, não execute o backend com esse fluxo enquanto uma IA local ou ferramenta não confiável tiver acesso irrestrito ao mesmo usuário/processo. A senha compartilhada também permite que qualquer integrante que a conheça descriptografe todas as versões históricas do arquivo. Ao remover alguém da equipe ou suspeitar de exposição, rotacione as credenciais, gere uma nova versão criptografada e troque a senha. Antes de tornar o repositório público, faça essa rotação também; versões antigas continuarão no histórico, mas os valores antigos precisam estar revogados.

### Alternativa: configuração local manual

Se necessário, também é possível copiar `.env.example` para `.env` na pasta `backend` e preencher as variáveis manualmente. Não compartilhe nem versione esse arquivo.

A URL JDBC deve seguir o formato:

```properties
DB_URL=jdbc:postgresql://HOST:PORTA/postgres?sslmode=require
DB_USERNAME=USUARIO_DO_BANCO
DB_PASSWORD=SENHA_DO_BANCO
```

Use os valores de host, porta e usuário correspondentes ao método de conexão escolhido no Supabase (conexão direta ou Session Pooler). Não suponha que o usuário do pooler seja igual ao usuário da conexão direta.

Consulte [Configuração do banco de desenvolvimento](docs/database/DATABASE-SETUP.md) para detalhes e cuidados.

### Variáveis opcionais da aplicação

| Variável | Padrão | Uso |
| --- | --- | --- |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Origens permitidas, separadas por vírgula. Não usar wildcard com credenciais. |
| `EMAIL_PROVIDER` | — (obrigatória) | Provedor de e-mail. Deve ser definido explicitamente: `noop` desativa o envio real (apenas registra o assunto, sem enviar) e `resend` seleciona o adaptador real via API REST do Resend. A ausência de configuração impede a inicialização. |
| `EMAIL_FROM` | — (vazio por padrão) | Remetente das mensagens transacionais. Obrigatória quando `EMAIL_PROVIDER=resend`; com `resend` e `EMAIL_FROM` ausente/vazio, a aplicação falha na inicialização. Em testes limitados com Resend sem domínio verificado, usar `onboarding@resend.dev`. |
| `RESEND_API_KEY` | — | Obrigatória quando `EMAIL_PROVIDER=resend`. Chave da API Resend; não versione, não registre em log e não coloque em arquivos versionados. A entrega real só pode ser validada com credenciais autorizadas. |
| `APP_PUBLIC_URL` | `http://localhost:5173` | URL pública usada para montar os links de verificação e recuperação enviados por e-mail. |

Com `EMAIL_PROVIDER=noop`, tokens de verificação e recuperação não são expostos em resposta HTTP, log ou console: sem provedor real, o fluxo de confirmação por e-mail não pode ser concluído manualmente.

**Limitação operacional conhecida (Resend):** enquanto o remetente for `onboarding@resend.dev` (sem domínio próprio verificado no Resend), a entrega real fica restrita ao endereço autorizado pela conta Resend. O envio para destinatários arbitrários depende da verificação de um domínio próprio e do uso de remetente desse domínio.

## Executar

Execute os comandos a partir da pasta `backend`.

Linux/macOS:
```bash
./mvnw spring-boot:run
```

Windows PowerShell:
```powershell
.\mvnw.cmd spring-boot:run
```

## Testes

Linux/macOS:
```bash
./mvnw test
```

Windows PowerShell:
```powershell
.\mvnw.cmd test
```

Os testes de integração utilizam PostgreSQL efêmero via Testcontainers. **Docker precisa estar instalado, em execução e acessível ao processo que executa Maven.** Se os testes forem iniciados pelo IntelliJ, o Docker também precisa estar corretamente configurado e acessível a partir do ambiente da IDE. Isso não é requisito para executar a aplicação no fluxo padrão com Supabase.

Se Docker não estiver disponível, é possível verificar apenas a compilação/empacotamento sem executar testes com:

```powershell
.\mvnw.cmd -DskipTests package
```

Esse comando **não valida os testes** e não deve ser tratado como substituto de `test` ou da CI. A CI executa os testes em runners com Docker disponível. Não use opções para ignorar testes como forma de declarar a validação concluída.

## Health check

Com a aplicação em execução:

- `GET /actuator/health`
- `GET /actuator/health/liveness`
- `GET /actuator/health/readiness`

Apenas os endpoints `health` e `info` são expostos via HTTP. Detalhes internos de saúde não são expostos.

## Banco de dados e migrations

- PostgreSQL é o banco oficial do projeto.
- Flyway é a fonte versionada do schema em `src/main/resources/db/migration`.
- Hibernate usa `ddl-auto=validate`: não cria nem altera tabelas.
- Não faça alterações manuais de schema no painel do Supabase como procedimento normal.
- Não edite migrations já aplicadas; crie uma nova migration corretiva.
- Não execute testes automatizados destrutivos no banco compartilhado.

A cadeia versionada contém V1–V5: V1 cria o schema inicial; V2 adiciona garantias de integridade para planos, aulas e cobranças; V3 semeia as versões `1.0` dos Termos de Uso e da Política de Privacidade; V4 permite o formato alfanumérico de CNPJ; V5 garante a unicidade de cobranças mensais por plano e início do período. A V1 foi criada com base em uma versão anterior do modelo; a referência documental vigente é a A14 v3.4, e mudanças posteriores são registradas em novas migrations. A CI utiliza PostgreSQL 17.11 via Testcontainers. Auditoria direta do Supabase Dev em 16/11/2026 confirmou V1–V4 aplicadas, com checksums coincidentes com os arquivos SQL da `main`. A V5 não foi aplicada no ambiente compartilhado; sua pré-validação encontrou zero duplicidades e a aplicação aguarda autorização explícita. Não deduza o estado do banco compartilhado apenas pela presença das migrations no Git.

Por padrão, Flyway não executa migrations ao iniciar a API. Para uma alteração aprovada no banco compartilhado, somente a pessoa autorizada deve configurar `FLYWAY_USERNAME` e `FLYWAY_PASSWORD` e iniciar uma vez com o perfil `migration`:

Linux/macOS:
```bash
SPRING_PROFILES_ACTIVE=migration ./mvnw spring-boot:run
```

Windows PowerShell:
```powershell
$env:SPRING_PROFILES_ACTIVE = "migration"
.\mvnw.cmd spring-boot:run
Remove-Item Env:SPRING_PROFILES_ACTIVE
```

O perfil `migration` usa credenciais separadas para Flyway. A API continua usando `DB_USERNAME` e `DB_PASSWORD` para runtime.

## Segurança do ambiente

- Use somente dados fictícios/sintéticos.
- Nunca utilize credenciais de produção no desenvolvimento.
- Nunca versione `.env` em texto puro, senhas, tokens ou connection strings reais. O único arquivo de ambiente permitido no Git é `backend/.env.enc`, criptografado com `age`.
- Não use credenciais administrativas do Supabase como credenciais permanentes da aplicação.
- O Supabase de desenvolvimento deve permanecer separado de qualquer futuro ambiente de produção.

## PostgreSQL local (opcional)

Quem preferir executar PostgreSQL localmente pode seguir [PostgreSQL local opcional](docs/database/LOCAL-DATABASE.md). Essa configuração é individual e não é requisito para contribuir com o Backend.

## Estado do Backend

Estado técnico de referência em 22/11/2026, após o merge da PR #28 na `main` (commit `612478a4e3ef0db03dee305a680f8c39ce29727b`), conforme evidências registradas no plano da Fase 2 e no histórico do repositório.

Implementado:

- **Fundação compartilhada:** configuração Spring Boot 4.1.2/Java 21, Problem Details, validação, correlação por `X-Request-Id`, UUIDv7, Actuator e contrato de e-mail com envio após commit.
- **Usuário/autenticação:** cadastro, verificação, login/logout, sessão, `/auth/me`, recuperação de senha, reenvio e aceite legal.
- **Professor:** criação coordenada no cadastro, `GET /professor` e `PATCH /professor` (JSON Merge Patch, apenas campos permitidos pelo contrato).
- **Alunos:** cadastro, consulta, filtros, edição, reativação, exportação CSV, anonimização, inativação com prévia e efeitos transversais, além do histórico de aulas.
- **Financeiro:** planos (listar/criar/consultar/atualizar/encerrar), cobranças (listar/consultar/baixar/cancelar), geração mensal, geração de cobranças por aula e exportação CSV.
- **Agenda:** criação/recorrência, consulta, edição, remarcação, cancelamento, status, prévias e histórico de aulas.
- **Integração transversal:** Agenda ↔ Financeiro e inativação de aluno coordenada entre Aluno, Agenda e Financeiro, com transação, bloqueios e regras de preservação de cobranças.
- **Testes:** CI #142 aprovada no HEAD validado da PR #28 (`23c7b9e4d6b9afaecb709164c3dc1f4aedda89ad`), com PostgreSQL 17.11/Testcontainers: 207 testes, 0 falhas, 0 erros e 0 ignorados; validação OpenAPI aprovada (8 warnings `tag-description` preexistentes, não bloqueantes), conforme registro do plano da Fase 2.

Ainda não implementado ou incompleto:

- **E-mail:** adaptador Resend implementado via API REST (`EMAIL_PROVIDER=resend`), com seleção por configuração, testes automatizados sem dependência de internet (mock HTTP, seleção/configuração com propriedades reais e `EmailDispatcher` após commit/rollback/falha sem reversão) e suíte backend verde em 22/11/2026 (228 testes, 0 falhas, 0 erros, 0 ignorados, PostgreSQL 17.11/Testcontainers). Entrega real validada em configuração local com `onboarding@resend.dev` (cadastro/verificação, recuperação e reenvio aceitos pela API; recebimento confirmado pelo usuário na caixa autorizada; confirmação de verificação concluída com HTTP 204). Pendências: secrets/configuração do ambiente hospedado, validação da CI no SHA final, revisão/integração por PR e validação hospedada quando configurada; envio a destinatários arbitrários depende de domínio próprio verificado no Resend. `EMAIL_PROVIDER=noop` desativa o envio; a chave real não deve ser versionada.
- **Página pública:** perfil, modalidades, publicação, consulta pública por slug e analytics. Há apenas estrutura inicial de persistência/consulta de propriedade; os handlers HTTP ainda não existem.
- **Conta do titular:** exportação de dados e encerramento da conta. As rotas estão no OpenAPI, mas não há implementação correspondente no Backend.
- **Segurança para hospedagem:** definir origens CORS reais, política final de cookies `SameSite`/`Secure`/domínio e HTTPS conforme a topologia.
- **Docker/CD:** Dockerfiles, Compose e pipeline de entrega ainda não foram implementados.

### Banco de dados

A cadeia Flyway versionada contém V1–V5. A última auditoria direta registrada do Supabase Dev (16/11/2026) confirmou V1–V4 aplicadas e com checksums coincidentes. A V5 está no repositório, mas permanece pendente de autorização explícita para aplicação no banco compartilhado. Não deduza o estado do banco apenas pela presença de migrations no Git.

### Validação recente

A execução Backend CI #142, no HEAD validado da PR #28 (`23c7b9e4d6b9afaecb709164c3dc1f4aedda89ad`), foi registrada como aprovada no plano da Fase 2: 207 testes, 0 falhas, 0 erros e 0 ignorados, com PostgreSQL 17.11/Testcontainers e validação OpenAPI aprovada. A validação de CI no SHA final desta rodada corretiva de QA ainda está pendente.

Os logs registraram um aviso do Spring Framework sobre a classe interna `ClockTestConfig` em `AbstractAgendaIntegrationTest` ser ignorada como configuração padrão em alguns testes da Agenda. Não bloqueou a CI, mas merece revisão futura.

A existência de rotas no contrato OpenAPI não significa que estejam implementadas. Consulte `docs/development/IMPLEMENTATION-STATUS.md` para o inventário detalhado.

## Docker, CD e deploy

Docker e CD continuam planejados e pendentes de implementação. A primeira implantação hospedada do Backend poderá ocorrer assim que estiver implementado, testado e preparado, independentemente da conclusão do Frontend, para apoiar testes, integração e apresentação. Essa primeira hospedagem não define a infraestrutura permanente. Para a apresentação final, o Compasso deverá estar implantado e validado como sistema integrado. A publicação permanece protegida por aprovação/acionamento manual; provedor e topologia ainda estão em aberto.
