# Docker, entrega contínua e deploy — Compasso

**Status:** Docker Backend 3.2 integrado pela PR #50; pipeline inicial de publicação da imagem Backend no GHCR implementado nesta branch. Docker Compose e deploy hospedado permanecem pendentes.
**Decisão vigente (SDA-010):** a primeira implantação hospedada do Backend pode ocorrer assim que estiver implementado, testado e preparado, independentemente da conclusão do Frontend. A apresentação final exige o sistema integrado implantado e validado.

## Objetivo

Preparar uma forma reproduzível de construir, testar, empacotar e entregar o Compasso. A primeira implantação hospedada do Backend poderá apoiar testes e integração antes da conclusão do Frontend; isso não define a infraestrutura permanente nem elimina a validação integrada exigida para a apresentação final.

## Docker

### Entregue — Backend 3.2 (PR #50)

- Dockerfile multi-stage do Backend e `.dockerignore` integrados à `main`.
- Build da imagem e execução local do container validados; inicialização Spring Boot, conexão PostgreSQL e endpoints Actuator health/liveness/readiness confirmados UP.
- Instruções de build, execução, variáveis, logs, health checks, limpeza e limitações registradas em [backend/README.md](../../backend/README.md).
- A imagem não inclui `.env`, credenciais, tokens, chaves nem arquivos de ambiente criptografados.

### Fora da entrega 3.2 / ainda pendente

- Avaliar e implementar Docker Compose para desenvolvimento/testes, incluindo somente os serviços necessários ao cenário escolhido.
- Avaliar automação de migrations em contêiner; Flyway permanece desabilitado por padrão na imagem e não deve ser executado contra banco compartilhado sem autorização.
- Considerar Docker para outros componentes somente quando houver implementação funcional e decisão de escopo.
- Manter alternativas documentadas para execução local sem Docker quando viáveis; Docker é necessário para Testcontainers e para executar a imagem.

## CD — publicação de imagem Backend (GHCR)

O workflow `.github/workflows/backend-cd.yml` implementa a primeira etapa da CD:

- **Registry escolhido:** GitHub Container Registry (GHCR).
- **Imagem:** `ghcr.io/isaquecarlos28/compasso-backend`.
- **Gatilho automático:** conclusão bem-sucedida do Backend CI em um push na `main`. A CD usa o SHA exato do push validado.
- **Gatilho manual:** `workflow_dispatch` na branch `main`, para publicar novamente uma versão validada ou executar a primeira publicação.
- **Tags:** `sha-<commit>` identifica imutavelmente o código publicado; `:main` é um alias mutável para a publicação mais recente.
- **Autenticação:** `GITHUB_TOKEN` com `packages: write`, sem PAT adicional.
- **Build:** Dockerfile existente em `backend/Dockerfile`, Buildx e cache do GitHub Actions.
- **Segurança:** actions externas fixadas em SHAs; nenhuma credencial de aplicação é inserida na imagem.

Essa etapa apenas constrói e publica a imagem. Não faz deploy, não altera infraestrutura, não executa migrations e não acessa o Supabase de desenvolvimento. A visibilidade inicial do pacote no GHCR deve ser conferida após a primeira publicação; não presumir que o pacote será público.

### Próximas etapas de CD ainda pendentes

- Executar e validar a primeira publicação real no GHCR após integrar o workflow.
- Decidir visibilidade do pacote (privado inicialmente é a expectativa segura; tornar público somente se necessário).
- Avaliar e implementar Docker Compose para desenvolvimento/testes.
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
- Visibilidade do pacote GHCR, a confirmar na primeira publicação.
- Estratégia de backup/rollback adequada ao ambiente selecionado.

## Critérios de conclusão

- Build da imagem Docker do Backend reproduzível e validado (concluído na entrega 3.2).
- Execução local da imagem do Backend documentada e validada (concluído na entrega 3.2).
- Pipeline de publicação GHCR implementado e protegido por Backend CI verde (implementado nesta branch; primeira publicação ainda pendente).
- Tags imutáveis por commit disponíveis e rastreáveis após primeira publicação.
- Se Compose for adotado, execução por Compose documentada e testada.
- Nenhum segredo embutido nas imagens.
- A primeira implantação hospedada do Backend é feita com autorização explícita e não depende do Frontend.
- A apresentação final ocorre com o sistema integrado implantado e validado.
- Publicações de produção permanecem protegidas por aprovação/acionamento manual.
- Procedimento de publicação, health checks, smoke tests e rollback documentado.
