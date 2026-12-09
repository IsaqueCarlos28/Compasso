# Desenvolvimento do Backend — Compasso API

API REST em Java 21 e Spring Boot 4.1.2, organizada como monólito modular.

## Documentação operacional

- [Setup local](BACKEND-SETUP.md): requisitos, ambiente criptografado e execução local.
- [Configuração do banco de desenvolvimento](../../backend/docs/database/DATABASE-SETUP.md): Supabase Dev, papéis, Flyway e aplicação controlada de migrations.
- [PostgreSQL local opcional](../../backend/docs/database/LOCAL-DATABASE.md): alternativa individual com banco local.
- [Regras de integridade](../../backend/docs/database/INTEGRITY-RULES.md): constraints, triggers, transações e locks.
- [Arquitetura](../architecture/BACKEND-ARCHITECTURE.md): módulos, dependências, transações, segurança e infraestrutura.
- [SPECs dos módulos](../../README.md#especificações-funcionais-e-técnicas): comportamento funcional e detalhes técnicos por módulo.
- [Contrato OpenAPI](../api/openapi.yaml): contrato HTTP oficial.
- [Runbook de Docker, Compose e hospedagem](DEPLOYMENT.md): execução conteinerizada, topologia Vercel + Render + Supabase, variáveis de ambiente, CORS e diagnóstico operacional.
- [CI e publicação da imagem Backend](CI.md): validações automatizadas, workflows e publicação GHCR.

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

As demais variáveis estão descritas no [guia de Setup](BACKEND-SETUP.md), no `.env.example` e nos guias de banco. Nunca versione `.env` em texto puro ou exponha credenciais.

## Estado e limites conhecidos

- O Backend do MVP está integrado ao Frontend e à hospedagem documentada no runbook.
- Os adaptadores NoOp, Resend e SMTP existem. O envio real via Resend e a recuperação de senha foram confirmados em homologação manual no ambiente publicado. A evidência disponível usou a mensagem observada de `onboarding@resend.dev`; isso não comprova domínio próprio de envio verificado nem validação do SMTP Gmail.
- A última observação direta documentada do Supabase Dev confirmou migrations V1–V7 com checksums coincidentes. A cadeia versionada no repositório é V1–V11, incluindo V8.1; não presumir que V8.1–V11 estejam aplicadas no banco remoto sem nova consulta.
- A identidade do projeto Supabase conectado ao Render ainda não está confirmada. Não presumir que seja o projeto Dev nem que exista um projeto de produção separado.
- A publicação do MVP não implica monitoramento contínuo, disponibilidade garantida ou prontidão comercial.
- Não alterar serviços, credenciais, migrations, dados ou infraestrutura compartilhada sem autorização explícita.
