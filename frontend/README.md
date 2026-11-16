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

A inicialização efetiva do cookie CSRF depende do comportamento do backend e deverá ser validada durante a integração. Não inventar uma rota de bootstrap CSRF fora do contrato OpenAPI.

## Documentação

- Stack e versões: `../docs/development/TECH-STACK.md`.
- Contrato HTTP: `../docs/api/openapi.yaml` e `../docs/api/README.md`.
- Instruções para agentes: `AGENTS.md` e `../AGENTS.md`.
