# Compasso — Frontend

Frontend do Compasso, construído com React, TypeScript e Vite.

## Requisitos

- Node.js **22.22.2 ou superior na linha 22.x** (a versão recomendada do projeto está registrada em `.nvmrc`).
- npm 10.x.

Confira as versões:

```bash
node --version
npm --version
```

## Instalação e execução

Na pasta `frontend`:

```bash
npm install
npm run dev
```

Após o primeiro `npm install`, mantenha `package-lock.json` versionado. Nas instalações seguintes e na CI, utilize `npm ci`.

## Arquitetura de estilos (Etapa 1)

- Tokens semânticos: definidos em `src/styles.css` em `:root` e `:root[data-theme='escuro']` (cores, foco, tipografia, superfícies).
- Camadas CSS: `@layer base` para resets/elementos HTML, `@layer components` para padrões reutilizáveis (`.btn`, `.input`, `.card`, `.notice`, `.skip-link` etc.) e utilitários Tailwind/utilitários próprios na camada de utilities.
- Tema global: `ThemeProvider` em `src/theme/ThemeProvider.tsx` é a fonte única de estado; `useTheme` consome o contexto. Evite estado local de tema em componentes.
- Regra: não sobrescrever utilitários/componentes com seletores de elemento fora de `@layer base`; prefira tokens semânticos e classes/componentes compartilhados.

## Scripts

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Servidor local Vite |
| `npm run typecheck` | Verificação TypeScript |
| `npm run lint` | ESLint |
| `npm run test` | Vitest em modo watch |
| `npm run test:run` | Vitest uma vez |
| `npm run build` | Typecheck e build de produção |
| `npm run preview` | Servir build localmente |
| `npm run test:e2e` | Testes E2E Playwright |
| `npm run format` | Formatar arquivos com Prettier |
| `npm run format:check` | Verificar formatação |

Para executar E2E pela primeira vez:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

## Configuração da API

Por padrão, o cliente HTTP utiliza `/api/v1`, permitindo proxy/reverse proxy na mesma origem. Para apontar a outra origem durante desenvolvimento, crie `frontend/.env.local` com:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

Ajuste a origem conforme a execução real do backend. Variáveis com prefixo `VITE_` são públicas e nunca devem conter segredos.

O cliente centralizado em `src/services/api`:
- envia cookies de sessão com `credentials: 'include'`;
- não utiliza JWT/Bearer;
- envia o header CSRF `X-XSRF-TOKEN` quando o cookie `XSRF-TOKEN` estiver disponível;
- interpreta respostas de erro `application/problem+json`.

O cliente participa do fluxo de sessão e CSRF já integrado ao Backend. A obtenção e renovação do cookie seguem os fluxos reais do Backend e o contrato OpenAPI; não inventar uma rota de bootstrap CSRF fora do contrato.

## Documentação

- Stack e versões: `../docs/development/TECH-STACK.md`.
- Contrato HTTP: `../docs/api/openapi.yaml` e `../docs/api/README.md`.
- Instruções para agentes: `AGENTS.md` e `../AGENTS.md`.

## Integração e hospedagem

O Frontend está integrado à API real e publicado na Vercel. Em produção, o cliente usa a base relativa `/api/v1`; `frontend/vercel.js` encaminha `/api` e `/api/:path*` para o Backend configurado pela variável server-side `BACKEND_URL`. No fluxo de proxy same-origin, não configurar a URL do Render como `VITE_API_BASE_URL` no bundle do navegador.

Topologia, configuração do proxy, variáveis Vercel/Render, CORS, sessão, CSRF e evidências da homologação manual estão no [runbook de deploy](../docs/development/DEPLOYMENT-DOCKER-CD.md). O status operacional documentado não substitui uma verificação de disponibilidade em tempo real.

## Docker de produção (Fase 2)

Artefatos: `Dockerfile`, `.dockerignore` e `nginx.conf`. A imagem serve o build Vite com Nginx unprivileged na porta 8080, com fallback SPA, endpoint `/healthz`, cache longo para `/assets/` e `index.html` sem cache longo.

Build (a partir da raiz do repositório):

```bash
docker build -f frontend/Dockerfile -t compasso-frontend:phase2 ./frontend
```

Execução local:

```bash
docker run --rm -p 8081:8080 --name compasso-frontend-phase2 compasso-frontend:phase2
```

Verificações rápidas:

```bash
curl -i http://localhost:8081/healthz
curl -i http://localhost:8081/login
```

Observações:

- O build usa `npm ci` e Node 22.23.5 (Alpine). Variáveis `VITE_*` são embutidas no build e são públicas; não passar segredos.
- `VITE_API_BASE_URL` não é definida na imagem de produção; o cliente mantém a base relativa padrão `/api/v1`.
- A imagem Docker do Frontend continua sendo um artefato de execução local/Compose; a hospedagem documentada do Frontend utiliza Vercel, não publicação de imagem Frontend no GHCR.

## Docker Compose full-stack (Fase 3)

O modo full-stack local usa `compose.yaml` + `compose.fullstack.yaml` para expor uma única origem em `http://localhost:8080`. O Nginx do frontend serve a SPA e encaminha `/api/*` ao backend pela rede padrão do Compose (DNS por nome de serviço). O backend não publica porta no host no modo full-stack, mas mantém conectividade de saída necessária (ex.: Supabase); ausência de publicação de porta no host não significa isolamento completo de rede.

Comandos (raiz do repositório):

```bash
# Defina o digest publicado pelo Backend CD (sem fallback para :main)
export BACKEND_IMAGE_DIGEST=sha256:<64hex>
bash scripts/validate-backend-image-ref.sh

# Backend-only (preservado)
docker compose -f compose.yaml up -d

# Full-stack
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack up -d --build

# Encerramento
docker compose -f compose.yaml -f compose.fullstack.yaml --profile fullstack down
```

PowerShell equivalente:

```powershell
$env:BACKEND_IMAGE_DIGEST="sha256:<64hex>"
pwsh -File scripts/validate-backend-image-ref.ps1
docker compose -f compose.yaml up -d
```

Pré-requisitos: Docker Compose v2.24.4+ (recomendado; `compose.fullstack.yaml` usa `!reset`, verifique com `docker compose version`), `backend/.env` local configurado (não versionado), `BACKEND_IMAGE_DIGEST=sha256:<64hex>` definido (raiz `.env` ou shell; sem fallback para `:main`) e validado por `scripts/validate-backend-image-ref.*`, Docker acessível e Supabase externo disponível. `BACKEND_IMAGE_TAG=sha-<40hex>` é opcional para rastreabilidade. `FLYWAY_ENABLED=false` é mantido pelo Compose. Sem proxy `/api/*` não há fallback SPA para API no modo full-stack; chamadas `/api/*` devem chegar ao backend ou retornar erro HTTP do proxy.
