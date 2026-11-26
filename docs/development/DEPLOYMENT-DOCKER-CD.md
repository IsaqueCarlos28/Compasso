# Docker, entrega contínua e deploy — Compasso

**Status:** Docker Backend 3.2 e publicação GHCR integrados e validados; Compose inicial para Backend + Supabase externo adicionado nesta etapa, com validação operacional local pendente. Frontend no Compose e deploy hospedado permanecem pendentes.
**Decisão vigente (SDA-010):** a primeira implantação hospedada do Backend pode ocorrer assim que estiver implementado, testado e preparado, independentemente da conclusão do Frontend. A apresentação final exige o sistema integrado implantado e validado.

## Objetivo

Preparar uma forma reproduzível de construir, testar, empacotar e entregar o Compasso. A primeira implantação hospedada do Backend poderá apoiar testes e integração antes da conclusão do Frontend; isso não define a infraestrutura permanente nem elimina a validação integrada exigida para a apresentação final.

## Docker

### Entregue — Backend 3.2 (PR #50)

- Dockerfile multi-stage do Backend e `.dockerignore` integrados à `main`.
- Build da imagem e execução local do container validados; inicialização Spring Boot, conexão PostgreSQL e endpoints Actuator health/liveness/readiness confirmados UP.
- Instruções de build, execução, variáveis, logs, health checks, limpeza e limitações registradas em [backend/README.md](../../backend/README.md).
- A imagem não inclui `.env`, credenciais, tokens, chaves nem arquivos de ambiente criptografados.
- A imagem publicada no GHCR também foi baixada e executada localmente com sucesso, usando as variáveis do ambiente de desenvolvimento.

### Compose inicial — Backend + Supabase externo

O arquivo `compose.yaml`, na raiz do repositório, inicia somente o Backend a partir da imagem publicada `ghcr.io/isaquecarlos28/compasso-backend:main`.

- O arquivo `backend/.env` é carregado em tempo de execução pelo Compose; ele precisa existir localmente e não pode ser versionado.
- O banco continua externo (Supabase de desenvolvimento), configurado por `DB_URL`, `DB_USERNAME` e `DB_PASSWORD`.
- A porta local `8080` é publicada para a porta `8080` do container.
- `FLYWAY_ENABLED=false` é imposto pelo Compose. Não há serviço de migration, banco local, volume ou dependência de inicialização.
- O pacote GHCR exige autenticação no ambiente validado; faça `docker login ghcr.io` com um token que tenha `read:packages` antes do pull.
- A tag `:main` é mutável. Execute `docker compose pull backend` para atualizar a imagem antes de recriar o container.

Esta configuração inicial ainda precisa ser executada e validada localmente com `docker compose`. O Frontend será adicionado em etapa posterior, quando sua imagem/Dockerfile e a integração entre os serviços estiverem prontas. PostgreSQL local permanece uma alternativa futura, não parte deste Compose.

### Fora do escopo atual / ainda pendente

- Avaliar automação de migrations em contêiner; Flyway permanece desabilitado por padrão e não deve ser executado contra banco compartilhado sem autorização.
- Conteinerizar e adicionar o Frontend quando a implementação e a configuração de comunicação estiverem prontas.
- Adicionar PostgreSQL local ao Compose somente se houver necessidade concreta, com volume persistente, healthcheck e configuração própria.
- Manter alternativas documentadas para execução local sem Docker quando viáveis; Docker é necessário para Testcontainers e para executar a imagem.

## CD — publicação de imagem Backend (GHCR)

O workflow `.github/workflows/backend-cd.yml` implementa a primeira etapa da CD e está integrado à `main` pela PR #52:

- **Registry:** GitHub Container Registry (GHCR).
- **Imagem:** `ghcr.io/isaquecarlos28/compasso-backend`.
- **Gatilho automático:** conclusão bem-sucedida do Backend CI em um push na `main`. A CD usa o SHA exato do push validado.
- **Gatilho manual:** `workflow_dispatch` na branch `main`, para publicar novamente uma versão validada.
- **Tags:** `sha-<commit>` identifica imutavelmente o código publicado; `:main` é um alias mutável para a publicação mais recente.
- **Autenticação:** `GITHUB_TOKEN` com `packages: write`, sem PAT adicional no workflow.
- **Build:** Dockerfile existente em `backend/Dockerfile`, Buildx e cache do GitHub Actions.
- **Segurança:** actions externas fixadas em SHAs; nenhuma credencial de aplicação é inserida na imagem.

### Primeira publicação — validada

- PR #52 integrada à `main`; commit de merge: `319baee7b7525454d761d00ca34de1f7f43234f8`.
- Backend CI e Frontend CI executados após o merge, ambos com conclusão bem-sucedida.
- Primeira execução automática do Backend CD: [run 45728149856](https://github.com/IsaqueCarlos28/Compasso/actions/runs/45728149856), concluída com sucesso.
- Jobs de checkout, configuração do Buildx, autenticação no GHCR e build/publicação da imagem concluídos com sucesso.
- Download da tag `:main` confirmado em máquina local com `docker pull`; digest recebido: `sha256:b18b6629bd77afaf1c640b69a48e358a8fbce01ce6ce7852a6cada29baaad16c`.
- Execução local do container criado a partir da imagem publicada validada pelo usuário.

O pacote exige autenticação para o pull no teste realizado; portanto, clientes devem usar credenciais GHCR com permissão `read:packages`. Não presumir acesso anônimo/público. A visibilidade e as permissões do pacote devem ser administradas nas configurações do GHCR, sem torná-lo público sem decisão explícita.

Essa etapa apenas constrói e publica a imagem. Não faz deploy, não altera infraestrutura, não executa migrations e não acessa o Supabase de desenvolvimento.

### Próximas etapas de CD ainda pendentes

- Validar localmente a configuração inicial do Docker Compose.
- Definir provedor e ambiente de hospedagem, variáveis/secrets, topologia e estratégia de deploy.
- Implementar deploy em ambiente não produtivo, caso adotado, com health checks e smoke tests.
- Projetar publicação em produção como etapa manual protegida por aprovação explícita.
- Documentar rollback e política de retenção/limpeza de imagens.

## Política de deploy

A **primeira implantação hospedada do Backend** pode ocorrer assim que o Backend estiver implementado, testado e preparado, sem aguardar a conclusão do Frontend. Ela pode ser temporária/migrável e serve a testes, integração, validação e apresentação. Exige configuração segura de secrets/variáveis, banco/migrations revisados, artefato validado e aprovação explícita.

A **apresentação final** exige Backend e Frontend integrados, implantados e validados como sistema completo. Nessa etapa, verificar health/readiness, smoke tests e fluxos críticos; registrar a versão implantada e o procedimento de rollback.

## Decisões ainda abertas

- Provedor de hospedagem e topologia final de frontend, backend e banco.
- Se será necessário ambiente de homologação separado.
- Manutenção das permissões/visibilidade do pacote GHCR; o pull autenticado foi validado.
- Estratégia de backup/rollback adequada ao ambiente selecionado.

## Critérios de conclusão

- Build da imagem Docker do Backend reproduzível e validado (concluído na entrega 3.2).
- Execução local da imagem do Backend documentada e validada (concluído na entrega 3.2).
- Pipeline de publicação GHCR implementado e protegido por Backend CI verde (concluído pela PR #52).
- Primeira publicação real no GHCR concluída com sucesso e registrada (concluído; run 45728149856).
- Tags por commit e `:main` publicadas; pull da tag `:main` e execução local da imagem publicada validados.
- Compose inicial para Backend + Supabase externo documentado; execução local ainda precisa ser validada.
- Se necessário, adicionar Frontend e/ou PostgreSQL local em etapas posteriores, com testes próprios.
- Nenhum segredo embutido nas imagens.
- A primeira implantação hospedada do Backend é feita com autorização explícita e não depende do Frontend.
- A apresentação final ocorre com o sistema integrado implantado e validado.
- Publicações de produção permanecem protegidas por aprovação/acionamento manual.
- Procedimento de publicação, health checks, smoke tests e rollback documentado.
