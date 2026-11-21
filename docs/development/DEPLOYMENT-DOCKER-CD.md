# Docker, entrega contínua e deploy — Compasso

**Status:** planejamento aprovado; implementação pendente.
**Decisão vigente:** deploy de produção somente na preparação para a apresentação e entrega do PI.

## Objetivo

Preparar uma forma reproduzível de construir, testar, empacotar e entregar o Compasso sem antecipar a publicação em produção.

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

O deploy de produção **não faz parte das etapas intermediárias de desenvolvimento**. Ele será executado apenas na preparação para a apresentação e entrega do PI, após:

1. MVP funcional e integrado.
2. Testes ponta a ponta, regressão e acessibilidade aprovados.
3. Revisão de segurança e configuração de secrets/variáveis.
4. Banco e migrations revisados e autorizados.
5. Pipeline CD e artefatos validados.
6. Aprovação explícita para publicar.

Na janela de entrega, executar o deploy, verificar health/readiness, smoke tests e fluxos críticos; registrar versão implantada e procedimento de rollback.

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
- Produção exige aprovação manual e permanece sem deploy até a apresentação/entrega.
- Procedimento de publicação, health checks, smoke tests e rollback documentado.