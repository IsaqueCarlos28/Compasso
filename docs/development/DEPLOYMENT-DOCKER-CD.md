# Docker, entrega contínua e deploy — Compasso

**Status:** planejamento aprovado; implementação pendente.
**Decisão vigente (SDA-010):** a primeira implantação hospedada do Backend pode ocorrer assim que estiver implementado, testado e preparado, independentemente da conclusão do Frontend. A apresentação final exige o sistema integrado implantado e validado.

## Objetivo

Preparar uma forma reproduzível de construir, testar, empacotar e entregar o Compasso. A primeira implantação hospedada do Backend poderá apoiar testes e integração antes da conclusão do Frontend; isso não define a infraestrutura permanente nem elimina a validação integrada exigida para a apresentação final.

## Docker

- Criar Dockerfile(s) multi-stage para os componentes que serão executados em contêiner.
- Definir configuração Docker Compose para desenvolvimento e testes, incluindo somente os serviços necessários ao cenário escolhido.
- Permitir execução e smoke tests dos artefatos conteinerizados.
- Manter configuração por variáveis de ambiente e secrets externos.
- Não copiar arquivos `.env`, credenciais, tokens, chaves ou arquivos de ambiente criptografados para as imagens.
- Fixar versões de imagens-base e documentar build, execução, logs, health checks e limpeza.
- Não tornar Docker obrigatório para o fluxo de desenvolvimento individual enquanto a equipe não aprovar essa mudança; manter alternativas documentadas quando viáveis.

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

- Build das imagens reproduzível.
- Execução por Compose documentada e testada.
- Nenhum segredo embutido nas imagens.
- CD produz artefatos versionados e rastreáveis.
- A primeira implantação hospedada do Backend é feita com autorização explícita e não depende do Frontend.
- A apresentação final ocorre com o sistema integrado implantado e validado.
- Publicações permanecem protegidas por aprovação/acionamento manual.
- Procedimento de publicação, health checks, smoke tests e rollback documentado.
