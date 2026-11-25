# Docker, entrega contínua e deploy — Compasso

**Status:** Docker Backend 3.2 implementado e integrado pela PR #50; Docker Compose, CD e deploy permanecem pendentes.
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

## CD — Continuous Delivery

- Reutilizar os gates de CI existentes: compilação, testes, análise de qualidade/segurança e validação OpenAPI.
- Construir artefatos/imagens identificados por commit ou tag imutável.
- Disponibilizar os artefatos em registry/local de distribuição a definir, sem escolher fornecedor nesta etapa.
- Separar configuração de desenvolvimento, homologação (se adotada) e produção.
- Manter o deploy de produção como etapa manual, protegida por aprovação explícita.
- Documentar versionamento, rastreabilidade, smoke tests e rollback.

## Política de deploy

A **primeira implantação hospedada do Backend** pode ocorrer assim que o Backend estiver implementado, testado e preparado, sem aguardar a conclusão do Frontend. Ela pode ser temporária/migrável e serve a testes, integração, validação e apresentação. Exige configuração segura de secrets/variáveis, banco/migrations revisados, artefato validado e aprovação explícita.

A **apresentação final** exige Backend e Frontend integrados, implantados e validados como sistema completo. Nessa etapa, verificar health/readiness, smoke tests e fluxos críticos; registrar a versão implantada e o procedimento de rollback.

## Decisões ainda abertas

- Provedor de hospedagem e registry de imagens.
- Se será necessário ambiente de homologação separado.
- Topologia final de frontend, backend e banco.
- Estratégia de backup/rollback adequada ao ambiente selecionado.

## Critérios de conclusão

- Build da imagem Docker do Backend reproduzível e validado (concluído na entrega 3.2).
- Execução local da imagem do Backend documentada e validada (concluído na entrega 3.2).
- Se Compose for adotado, execução por Compose documentada e testada.
- Nenhum segredo embutido nas imagens.
- CD produz artefatos versionados e rastreáveis.
- A primeira implantação hospedada do Backend é feita com autorização explícita e não depende do Frontend.
- A apresentação final ocorre com o sistema integrado implantado e validado.
- Publicações permanecem protegidas por aprovação/acionamento manual.
- Procedimento de publicação, health checks, smoke tests e rollback documentado.
