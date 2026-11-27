# Integração futura Frontend (Vercel) — Backend (Render)

**Status:** planejamento/documentação. Nenhuma alteração de frontend, Vercel, proxy ou infraestrutura foi implementada nesta fase. Esta fase preparou apenas o backend para deploy no Render.

## 1. Arquitetura planejada

- **Frontend:** Vercel (deploy futuro).
- **Backend:** Render (imagem Docker GHCR por tag rastreável `sha-<commit>`; imutabilidade efetiva depende de política do registry).
- **Banco:** Supabase PostgreSQL.
- **Sem domínio próprio no MVP.**

Fluxo planejado:

1. Navegador acessa o frontend na Vercel.
2. Chamadas do frontend para `/api/*` são encaminhadas pela Vercel ao backend no Render por rewrite/proxy reverso.
3. Backend no Render acessa o Supabase.

Objetivo do proxy same-origin: manter frontend e API sob a mesma origem visível ao navegador, simplificar cookies/CSRF, evitar cookies de terceiros e reduzir necessidade de CORS no fluxo normal do app.

## 2. Proxy reverso Vercel (`/api/*`)

A implementar na fase de frontend/deploy Vercel. Requisitos esperados:

- Reescrever `/api/:path*` para `https://<servico-render>/api/:path*`, preservando path e query string.
- Preservar métodos HTTP (GET, POST, PATCH, DELETE, OPTIONS).
- Preservar headers relevantes, incluindo `Content-Type`, `Accept`, `Cookie`, `X-XSRF-TOKEN`.
- Preservar body da requisição e status/body da resposta.
- Preservar headers `Set-Cookie` do backend.
- Encaminhar por HTTPS.
- Avaliar headers encaminhados (`X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`) e compatibilidade com `SERVER_FORWARD_HEADERS_STRATEGY=framework` no backend.
- Não cachear respostas autenticadas/API por padrão.
- Tratar barras finais e prefixos sem alterar `/api/v1/...`.

**Validação necessária:** o frontend atual usa `VITE_API_BASE_URL` com default relativo `/api/v1` (`frontend/src/services/api/client.ts`); no build Vercel, confirmar que a base permanece same-origin (`/api/v1`) e não aponta diretamente para o Render.

## 3. Sessões, cookies e CSRF

Pontos a validar na integração futura:

- `JSESSIONID`: cookie de sessão HttpOnly. Em HTTPS, deve ser `Secure`. Em same-origin via proxy Vercel, `SameSite=Lax` é esperado como padrão compatível; não usar `SameSite=None` automaticamente.
- `XSRF-TOKEN`: cookie legível por JS; backend espera header `X-XSRF-TOKEN`.
- Fluxo: frontend obtém `XSRF-TOKEN` (cookie emitido pelo backend) e envia `X-XSRF-TOKEN` em requisições mutáveis.
- Chamadas fetch/HTTP devem incluir credenciais conforme necessário (`credentials: include`/equivalente) e respeitar CORS/CSRF.
- Confirmar que o proxy preserva `Set-Cookie` e `Cookie`.
- Confirmar que `request.isSecure()`/esquema HTTPS é reconhecido corretamente pelo backend com forwarded headers.

## 4. CORS e origem pública

- Com proxy same-origin, CORS de navegador não deve ser necessário para o fluxo normal do frontend.
- `CORS_ALLOWED_ORIGINS` no backend deve permanecer restritivo e explícito. Se acesso cross-origin direto for necessário, configurar apenas origem canônica conhecida; nunca `*` com credenciais.
- `APP_PUBLIC_URL` no backend deve apontar para a origem pública HTTPS da Vercel quando o frontend estiver implantado, pois é usada em links de e-mail.

## 5. Headers de segurança na Vercel (decisões aprovadas, não implementadas)

Aplicar na fase de frontend/Vercel, após validação:

- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- `Content-Security-Policy-Report-Only` inicialmente. Não bloquear recursos na primeira etapa. Construir política com base em inventário real do frontend (inclui script inline de bootstrap de tema em `frontend/index.html` e Google Fonts em `fonts.googleapis.com`/`fonts.gstatic.com`). Evoluir para enforcement após validação.
- HSTS somente após confirmação de HTTPS, inicialmente `max-age=300`, sem `includeSubDomains` e sem `preload`. Priorizar domínio público da Vercel.

Verificar também duplicação/conflito com headers já enviados pelo backend (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Cache-Control`, `X-Request-Id`).

## 6. Validações futuras de integração

- Login/logout/sessão expirada.
- CSRF em POST/PATCH/DELETE.
- Requisições autenticadas com cookie de sessão.
- Downloads CSV e headers de resposta.
- Erros Problem Details e `X-Request-Id`.
- Comportamento em 401/403/404/5xx através do proxy.
- Verificar que não há chamadas absolutas diretas ao Render no frontend em produção.
- Confirmar HTTPS, cookies `Secure` e ausência de mixed content.

## 7. Fora de escopo desta fase

- Não criar/alterar `vercel.json`.
- Não configurar projeto Vercel.
- Não implementar proxy reverso.
- Não alterar código do frontend.
- Não aplicar headers na Vercel.
- Não fazer deploy do frontend.