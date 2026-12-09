# Configuração do banco de desenvolvimento

## Ambiente padrão

O ambiente padrão do Backend é o projeto Supabase dedicado ao desenvolvimento da equipe. Ele contém PostgreSQL convencional e é acessado pela aplicação Spring Boot via JDBC.

O projeto de desenvolvimento deve ser separado de qualquer futuro banco de produção. Utilize exclusivamente dados fictícios.

## Obter os dados de conexão

Solicite à pessoa responsável pelo Supabase de desenvolvimento:

- Host e porta da conexão aprovada.
- Nome do banco.
- Nome do usuário correspondente ao método de conexão.
- Senha de runtime, distribuída por canal privado.
- Confirmação de que a conexão JDBC é permitida na rede utilizada.
- Versão principal do PostgreSQL do projeto.

O Supabase oferece conexão direta e poolers. A conexão direta é preferível quando a rede suporta IPv6. Em redes IPv4 ou restritas, use o Session Pooler quando indicado pelo painel do projeto.

Para a aplicação Java, a URL precisa ser JDBC:

```properties
DB_URL=jdbc:postgresql://HOST:PORTA/postgres?sslmode=require
DB_USERNAME=USUARIO_DE_RUNTIME
DB_PASSWORD=SENHA_DE_RUNTIME
```

Substitua os valores pelos dados exatos do painel. No Session Pooler, o formato do nome de usuário pode ser diferente do usuário da conexão direta. Não adivinhe esses valores.

Não use Transaction Pooler para executar migrations Flyway que dependam de comportamento de sessão.

## Configurar o Backend

O arquivo `backend/.env.enc` é versionado no Git e contém as variáveis de desenvolvimento criptografadas com `age`. A senha é compartilhada separadamente com integrantes autorizados. Consulte o README do Backend para os passos completos de geração, atualização e inicialização com os scripts PowerShell 7.

O script de inicialização descriptografa o arquivo em memória, define as variáveis no processo e inicia o Maven Wrapper sem criar `.env` em texto puro. Para configuração individual manual, copie `.env.example` para `.env` na pasta `backend`, preencha as variáveis e inicie a aplicação pela IDE ou pelo Maven Wrapper.

O Spring Boot carrega o arquivo `.env` local quando presente. Variáveis do ambiente da máquina/IDE têm precedência sobre os valores do arquivo local. O `.env` em texto puro é ignorado pelo Git e nunca deve ser enviado em commits. O `backend/.env.enc` é a exceção intencional: deve ser versionado.

**Build e execução:** use sempre o Maven Wrapper versionado em `backend/mvnw` e `backend/mvnw.cmd`, a partir da pasta `backend`. Não é necessário Maven global. O Wrapper baixa a distribuição Maven fixada no repositório, mas exige JDK 21 instalado e configurado.

## Migrations e banco compartilhado

Flyway é a única fonte de verdade do schema. As migrations versionadas ficam em `backend/src/main/resources/db/migration`. Não manter nem aplicar snapshots SQL paralelos para instalar, atualizar, validar ou reconstruir o banco; use a cadeia Flyway em um banco vazio ou já existente conforme o procedimento documentado.

### Cadeia versionada (V1–V11)

- **V1** — schema inicial.
- **V2** — integridade de planos, aulas e cobranças; remove `DELETE` de `plano_pagamento` e `pagamento` do runtime.
- **V3** — seed das versões legais iniciais.
- **V4** — CNPJ alfanumérico (`^[0-9A-Z]{12}[0-9]{2}$`), sem reescrita de dados existentes.
- **V5** — unicidade de cobrança mensal por plano e início de período.
- **V6** — backfill de perfis públicos para professores existentes.
- **V7** — ajuste para anonimização de descrição de pagamento cancelado.
- **V8** — coluna histórica `foto_url` em `perfil_publico`. O upload de foto foi removido do produto; a coluna não é usada pela aplicação e permanece apenas por compatibilidade de histórico.
- **V8.1** — reinicialização explícita dos dados descartáveis, catálogo interno de modalidades, contratação aluno–modalidade, vínculo obrigatório aula–plano, unicidade ativa por aluno/modalidade, cópias independentes da Página pública e recriação das versões legais. Esta é a transformação estrutural originalmente numerada como V8 na branch `feature/ui-restructuring`; na convergência com a `main` ela foi re-versionada para V8.1 porque a V8 histórica da `main` já existe e as migrations V9/V10 dependem do schema estrutural (a V10 valida `aula.fim_em` depois do truncamento da V8.1).
- **V9** — valor de referência no catálogo interno de modalidades.
- **V10** — `aula.fim_em NOT NULL`, com teste de rollback preservado.
- **V11** — alinha o gatilho `validar_e_proteger_pagamento()` à regra de vencimento mensal da aplicação: o vencimento é a primeira data com o dia configurado igual ou posterior ao início do ciclo, usando o mês seguinte quando o dia cair antes (com ajuste de fim de mês). Não é destrutiva: apenas redefine a função, mantendo as demais invariantes.

A V8.1 é intencionalmente destrutiva para os dados das 13 tabelas de aplicação listadas no próprio SQL. Preserva `flyway_schema_history`, os papéis `compasso_runtime`/`compasso_migrator`, seus grants, schema e objetos estruturais.

A V1 configura privilégios padrão para tabelas futuras criadas pelo papel que executa migrations. O runtime não recebe `CREATE` no schema `public` nem acesso à `flyway_schema_history`. Os papéis `compasso_runtime` e `compasso_migrator` devem existir antes da execução; criação/credenciais são responsabilidade administrativa do ambiente.

### Estado do Supabase compartilhado

A cadeia versionada no repositório contém V1–V11, incluindo V8.1. A aplicação remota de V8.1–V11 no Supabase Dev não está confirmada neste documento. Não deduza o estado atual do banco compartilhado pela presença de migrations no Git. Antes de qualquer operação, consulte `flyway_schema_history` por procedimento read-only autorizado e compare versões e checksums com os arquivos versionados. A identidade do projeto Supabase conectado ao Render também não está confirmada; não presuma que seja o projeto Dev ou um projeto de produção separado.

### Aplicação controlada

Por padrão, Flyway fica desativado ao iniciar a API (`FLYWAY_ENABLED=false`). Para alteração aprovada no banco compartilhado, somente pessoa autorizada deve configurar `FLYWAY_USERNAME`/`FLYWAY_PASSWORD` e usar o profile `migration` uma única vez:

```powershell
$env:SPRING_PROFILES_ACTIVE = "migration"
.\mvnw.cmd spring-boot:run
Remove-Item Env:SPRING_PROFILES_ACTIVE
```

Linux/macOS:

```bash
SPRING_PROFILES_ACTIVE=migration ./mvnw spring-boot:run
```

O profile `migration` usa conexão própria para Flyway; a API mantém `DB_*` para runtime. Após executar, confira `flyway_schema_history` e não mantenha o profile ativo no uso diário.

A validação automatizada das migrations usa PostgreSQL 17.11/Testcontainers. Isso não substitui a conferência read-only do estado remoto nem a autorização operacional específica para aplicar migrations.

Ambientes que já aplicaram a V8 histórica da `main` (foto) recebem a V8.1 em seguida. Ambientes que tenham aplicado a V8 estrutural da branch antiga de reestruturação precisam de intervenção manual documentada: o checksum da V8 não coincide com a V8 histórica e não se deve executar `repair`, `baseline` ou `clean` sem autorização explícita.

Antes de aplicar migration no banco compartilhado:

- Confirme cobertura pela CI atual (PostgreSQL 17.11). PostgreSQL 16 não faz parte da matriz atual.
- Revise SQL e aderência à A14/modelo vigente.
- Coordene com a equipe e obtenha autorização explícita.
- Confirme ausência de efeito destrutivo não aprovado.
- Não edite migration já aplicada; crie migration corretiva.
- Não execute testes destrutivos no Supabase compartilhado.

## Problemas comuns

- **Falha de autenticação:** confira usuário e senha, incluindo o formato de usuário exigido pelo pooler.
- **Falha de conexão/timeout:** confira host, porta, conectividade da rede e método de conexão.
- **Erro de SSL:** mantenha `sslmode=require` na URL JDBC quando exigido pelo Supabase.
- **Variável ausente:** confirme que o arquivo se chama exatamente `.env`, está na pasta `backend` e contém as variáveis obrigatórias.
- **Erro de schema:** não tente resolver criando tabelas manualmente; confira o estado das migrations e peça revisão.

## Segurança

Nunca:
- versione o arquivo `.env` em texto puro;
- compartilhe senha ou connection string em canais públicos;
- use dados pessoais reais;
- utilize credenciais de produção no ambiente de desenvolvimento;
- utilize credenciais administrativas como credenciais permanentes do Backend.
