# Arquitetura do Backend — Compasso

**Status:** decisões arquiteturais aprovadas para o MVP; implementação parcial.  
**Última revisão:** 14/11/2026.  
**Fonte complementar:** registros SDA-001 a SDA-009 no Notion, vinculados na página de decisões do projeto.

## 1. Objetivo e princípios

Este documento é a referência técnica para implementar e revisar o backend. Requisitos funcionais, regras de negócio, MVP e decisões de produto continuam no Notion. Não ampliar o escopo com base em sugestões técnicas.

Princípios:
- Simplicidade adequada ao MVP; evitar overengineering.
- Monólito modular, sem microserviços.
- Regras de negócio pertencem aos módulos de domínio.
- Banco de dados protege integridade; aplicação executa os casos de uso.
- Decisões aprovadas não significam que a funcionalidade já esteja implementada.

## 2. Stack e persistência

- Java 21 LTS e Spring Boot 4.1.2, conforme stack aprovada no projeto.
- PostgreSQL 17 (ambiente Supabase Dev atualmente em 17.11).
- Flyway para evolução do schema.
- Hibernate com `ddl-auto=validate`.
- Maven Wrapper versionado no repositório.
- UUIDv7 gerado pela aplicação; não depender de função nativa do PostgreSQL.

### Credenciais e migrations

- `compasso_runtime`: operações normais da aplicação.
- `compasso_migrator`: aplicação de migrations.
- Profile padrão: Flyway desabilitado.
- Profile `migration`: habilita execução explícita com credenciais próprias.
- Nunca editar migration já aplicada; corrigir por nova migration.
- Não utilizar Hibernate `update` ou `create`.

## 3. Organização modular

Módulos de domínio:
- `usuario`
- `professor`
- `aluno`
- `agenda`
- `financeiro`
- `pagina_publica`

Módulo transversal:
- `shared`, sem dependência dos módulos de domínio.

Camada de aplicação:
- `application`, para orquestrar casos de uso que atravessam módulos.

Estrutura interna padrão de cada módulo: `controller`, `dto`, `entity`, `repository` e `service`. Criar mappers apenas quando necessário.

### Regras de dependência

- Módulos chamam funcionalidades de outros módulos por seus Services públicos, nunca acessando diretamente seus Repositories.
- Não criar dependências cíclicas; não usar `@Lazy` para mascarar ciclos.
- `usuario` não depende de módulos de negócio.
- `professor` pode consultar `usuario`; o inverso não deve ocorrer.
- `aluno`, `agenda`, `financeiro` e `pagina_publica` podem depender de `professor` quando necessário.
- `agenda` pode acionar `financeiro` para operações associadas a aulas; `financeiro` não chama `agenda`.
- `shared` não depende de módulos de domínio.
- `application` pode coordenar Services de vários módulos, mas não deve duplicar suas regras.

## 4. Camada application e transações

Casos de uso que atravessam módulos ficam na camada `application`. Exemplo: `InativarAlunoUseCase` coordena aluno, agenda e financeiro, enquanto cada módulo mantém a implementação de suas regras.

Cada caso de uso possui limite transacional explícito. Quando alterações em vários módulos formam uma única operação de negócio, todas são confirmadas juntas ou revertidas juntas.

A camada `application` coordena a transação. Services dos módulos participam da mesma unidade de trabalho, sem criar transações independentes para cada etapa.

Exemplos de operações transversais:
- Inativar aluno e tratar aulas, cobranças e plano relacionados.
- Remarcar aula e atualizar a cobrança pendente correspondente.
- Cancelar aula e cancelar cobrança pendente correspondente.
- Criar plano e primeira cobrança, quando aplicável.
- Criar aulas recorrentes e cobranças correspondentes, quando aplicável.

Respeitar a ordem de locks já definida no domínio, incluindo plano antes de aula. Não manter transação aberta durante chamadas externas.

## 5. Geração mensal de cobranças

- Agendamento diário com Spring `@Scheduled`.
- Fuso horário explícito: `America/Sao_Paulo`.
- O agendador apenas identifica trabalho devido e delega a um caso de uso da camada `application`.
- A rotina recupera períodos que ficaram sem processamento durante indisponibilidade.
- Cálculos e regras financeiras permanecem no domínio/caso de uso.
- Constraints específicas no PostgreSQL protegem contra duplicidade.
- Não adicionar Quartz, filas ou infraestrutura distribuída no MVP.

Detalhes operacionais do algoritmo e consultas serão definidos durante a implementação, respeitando as regras financeiras já aprovadas no Notion.

## 6. Integração de e-mail

- Definir contrato interno `EmailSender`.
- Implementar adaptador para o provedor escolhido; o provedor ainda será definido na implementação.
- Persistir token/dados primeiro e tentar enviar somente após o commit.
- Falha de envio não desfaz operação já persistida.
- Disponibilizar reenvio de verificação/recuperação.
- No MVP, não implementar broker, fila, Outbox ou retentativa automática.

Limitação aceita: a aplicação pode cair depois do commit e antes do envio, causando perda daquela tentativa. O usuário poderá solicitar novo envio.

## 7. Autenticação, sessão e segurança web

- Spring Security stateful com cookie `JSESSIONID`.
- Expiração após 30 minutos de inatividade.
- Sessões armazenadas em memória.
- Logout invalida a sessão; reiniciar a aplicação encerra sessões existentes.
- Uma única instância do backend no MVP.
- JWT, Redis, sessão compartilhada e escalabilidade horizontal fora do escopo atual.
- Se múltiplas instâncias forem necessárias, reavaliar a estratégia de sessão antes de adotá-las.

### CORS, CSRF e cookies

- CORS permite apenas origens explicitamente autorizadas.
- Credenciais habilitadas; nunca usar wildcard com credenciais.
- CSRF habilitado com `CookieCsrfTokenRepository`.
- Cookie CSRF: `XSRF-TOKEN`; header: `X-XSRF-TOKEN`.
- `JSESSIONID` com `HttpOnly`.
- Definir `SameSite` quando a topologia de hospedagem frontend/backend for conhecida.
- HTTPS obrigatório antes do lançamento público.
- CSP será definida quando o frontend estiver estabelecido.
- Não incluir `Idempotency-Key` na allowlist CORS do MVP, pois idempotência genérica não foi aprovada.

## 8. Persistência e integridade

PostgreSQL é a fonte de verdade. Usar constraints para proteger invariantes estruturais (unicidade, chaves estrangeiras, obrigatoriedade e restrições de valores aplicáveis).

Não implementar regras de negócio complexas em triggers. A aplicação executa o caso de uso e o banco protege a integridade dos dados.

## 9. Testes

- Testes unitários para regras de negócio isoladas.
- Testes de integração para Services, Repositories, transações e constraints.
- Testes de API para autenticação, autorização e contratos HTTP.
- Testcontainers com PostgreSQL 17, alinhado à versão principal do ambiente.
- Executar migrations Flyway desde um banco descartável limpo.
- Não utilizar H2 como substituto do PostgreSQL para testes de persistência.
- Não utilizar o Supabase de desenvolvimento como banco de testes automatizados.
- Integrar a suíte ao GitHub Actions na etapa de CI.

A execução local de Testcontainers exige Docker acessível ao processo Maven. Se indisponível, registrar a limitação; build sem esses testes não representa validação completa.

## 10. Isolamento e autorização por professor

A identidade do professor deve ser resolvida no backend a partir da sessão autenticada. Não confiar em `professor_id` enviado pelo frontend como prova de autorização. Recursos pertencentes a outro professor devem ser tratados como não encontrados (404), conforme a política de segurança aprovada.

## 11. Tratamento de erros e validação

- Bean Validation para formato, obrigatoriedade e validação de entrada.
- Regras de negócio nos Services/casos de uso.
- Tratamento centralizado por `@RestControllerAdvice`.
- Respostas de erro no formato `ProblemDetail` (RFC 9457), sempre com `code` estável e `requestId`; erros de validação também incluem a extensão `errors` por campo.
- Respostas de erro usam `application/problem+json`; o servidor retorna `X-Request-Id` também no header da resposta.
- Não expor stack traces, detalhes internos ou dados sensíveis ao cliente.

## 12. Contrato da API

As convenções globais e o contrato HTTP são documentados em `docs/api/README.md`. O arquivo `docs/api/openapi.yaml` é a fonte oficial do contrato OpenAPI 3.1. A primeira versão formaliza as convenções compartilhadas e `GET /api/v1/auth/me`; os demais endpoints serão especificados e adicionados após a definição das SPECs, sem antecipar comportamentos não aprovados.

## 13. Decisões relacionadas e pendências

Registros detalhados: SDA-001 a SDA-009 na pasta `02_DECISOES` do Notion.

Pendências deliberadas para etapas posteriores:
- Escolha do provedor de e-mail.
- `SameSite`, origens e configuração final de cookies após definição da hospedagem do frontend.
- Detalhamento operacional do algoritmo de recuperação do agendador.
- Configuração completa de CI/Testcontainers.
- CSP quando o frontend estiver definido.

Essas pendências não autorizam antecipar ferramentas ou ampliar o escopo do MVP.
