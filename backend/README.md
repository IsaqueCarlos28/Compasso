# Backend — Compasso API

API REST em Java 21 e Spring Boot 4.1.2, organizada como monólito modular.

## Documentação operacional

- [Setup local](../docs/SETUP.md): requisitos, ambiente criptografado e execução local.
- [Configuração do banco de desenvolvimento](docs/database/DATABASE-SETUP.md): Supabase Dev, papéis, Flyway e aplicação controlada de migrations.
- [PostgreSQL local opcional](docs/database/LOCAL-DATABASE.md): alternativa individual com banco local.
- [Regras de integridade](docs/database/INTEGRITY-RULES.md): constraints, triggers, transações e locks.
- [Arquitetura](../docs/architecture/BACKEND-ARCHITECTURE.md): módulos, dependências, transações, segurança e infraestrutura.
- [SPECs dos módulos](../docs/specs/README.md): comportamento funcional e detalhes técnicos por módulo.
- [Contrato OpenAPI](../docs/api/openapi.yaml): contrato HTTP oficial.
- [Runbook de Docker, Compose e hospedagem](../docs/development/DEPLOYMENT-DOCKER-CD.md): execução conteinerizada, topologia publicada Vercel + Render + Supabase, variáveis de ambiente, CORS e diagnóstico de e-mail/recuperação de senha.
- [Registro de integração Gate 2](../docs/development/GATE-2-INTEGRATION-RECORD.md): histórico do Gate 2 e homologação complementar do deploy publicado (01/12/2026).

## Comandos essenciais

Execute a partir desta pasta.

```powershell
# Executar localmente
.\mvnw.cmd spring-boot:run

# Testes
.\mvnw.cmd test

# Verificação completa (equivalente ao verify da CI)
.\mvnw.cmd --batch-mode --no-transfer-progress verify
```

Linux/macOS: use `./mvnw` com os mesmos argumentos. O projeto exige JDK 21; Testcontainers exige Docker acessível ao Maven. Um build com testes desabilitados não substitui a verificação completa.

## Variáveis de e-mail

| Variável | Quando necessária | Finalidade |
| --- | --- | --- |
| `EMAIL_PROVIDER` | Sempre | `noop`, `resend` ou `smtp`. |
| `EMAIL_FROM` | Resend/SMTP | Remetente transacional. |
| `RESEND_API_KEY` | Resend | Chave de API do Resend. |
| `SMTP_HOST`, `SMTP_PORT` | SMTP | Host e porta `587` (STARTTLS) ou `465` (SSL implícito). |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | SMTP | Credenciais SMTP; para Gmail, usar senha de aplicativo. |
| `SMTP_CONNECT_TIMEOUT_MS`, `SMTP_READ_TIMEOUT_MS`, `SMTP_WRITE_TIMEOUT_MS` | SMTP, opcionais | Timeouts de conexão, leitura e escrita. |

As demais variáveis estão descritas no [guia de Setup](../docs/SETUP.md), no `.env.example` e nos guias de banco. Nunca versione `.env` em texto puro ou exponha credenciais.

## Estado e limites

O Backend do MVP está implementado e integrado. Os adaptadores NoOp, Resend e SMTP existem. O envio real de e-mail via Resend e a recuperação de senha foram confirmados em homologação manual no ambiente publicado; consulte o [registro de integração](../docs/development/GATE-2-INTEGRATION-RECORD.md) e o [runbook de hospedagem](../docs/development/DEPLOYMENT-DOCKER-CD.md). A evidência do teste de e-mail usou a mensagem observada de `onboarding@resend.dev`; não inferir daí que um domínio próprio de envio esteja verificado. A última auditoria direta registrada do Supabase Dev (24/11/2026) confirmou migrations V1–V7 com checksums coincidentes, mas não representa uma nova consulta ao banco nesta revisão.

Docker Backend, Compose backend-only/full-stack, Infra CI e Backend CD/GHCR foram integrados à `main` pela PR #65. A preparação para hospedagem foi integrada pela PR #64. **O MVP está publicado** com Frontend na Vercel e Backend no Render, conectado ao PostgreSQL Supabase. A publicação não autoriza mudanças futuras em serviços, credenciais, migrations ou infraestrutura compartilhada sem autorização explícita.
