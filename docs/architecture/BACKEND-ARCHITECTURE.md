# Arquitetura do Backend — Compasso

**Status:** decisões arquiteturais aprovadas para o MVP; implementação integrada na `main` com fechamento técnico 2.8.x.  
**Última revisão documental de metadados:** 09/12/2026. Referência Git atual: `main` em `625a018b90e26c8099dda8fe3cc5171673c23e54`. A descrição detalhada de módulos e dependências ainda requer conferência sistemática contra o código atual; não interpretar a data deste cabeçalho como uma auditoria integral de cada regra.  
**Fonte complementar:** registros SDA-001 a SDA-010, decisões técnicas D-012 a D-014 e decisões funcionais no Notion.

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

### Estrutura observada no código (`main` 625a018b)

A estrutura acima é uma convenção de referência, não uma lista obrigatória idêntica em todos os módulos. A árvore atual confirma os seis pacotes de domínio (`usuario`, `professor`, `aluno`, `agenda`, `financeiro`, `pagina_publica`) e os pacotes transversais `shared` e `application`. Há variações intencionais: `financeiro` contém `scheduler`; `usuario` contém `security`; `application` contém `controller`, `dto`, `exportacao`, `security` e `usecase`; `shared` contém `config`, `email`, `error`, `jackson`, `normalization`, `uuid` e `web`. Os módulos de domínio mantêm pacotes próprios de controller/dto/entity/repository/service conforme suas necessidades. A existência de diretórios vazios ou `.gitkeep` não deve ser tratada como implementação de camada.

### Regras de dependência

- Módulos chamam funcionalidades de outros módulos por seus Services públicos, nunca acessando diretamente seus Repositories.
- Não criar dependências cíclicas; não usar `@Lazy` para mascarar ciclos.
- `usuario` não depende de módulos de negócio.
- `professor` pode consultar `usuario`; o inverso não deve ocorrer.
- `aluno`, `agenda`, `financeiro` e `pagina_publica` podem depender de `professor` quando necessário.
- `agenda` pode acionar `financeiro` para operações associadas a aulas; `financeiro` não chama `agenda`.
- O código atual também faz `agenda` depender de `pagina_publica` por `ModalidadeAulaService`, usado para validar modalidade em `AgendaService`. Essa dependência não consta da matriz de dependências da SDA-001 e está registrada como divergência a avaliar; não deve ser ocultada nem tratada como decisão arquitetural aprovada.
- `shared` não depende de módulos de domínio.
- `application` coordena os casos de uso transversais implementados nessa camada; não é obrigatória para toda operação que atravessa módulos. A Agenda coordena diretamente, em seu próprio Service e transação, os efeitos sobre cobranças por aula, chamando o Service público do Financeiro.

## 4. Camada application e transações

Casos de uso que atravessam módulos ficam na camada `application`. Exemplo: `InativarAlunoUseCase` coordena aluno, agenda e financeiro; `EncerrarContaUseCase` coordena encerramento RF44 com efeitos transversais e invalidação pós-commit.

Cada caso de uso possui limite transacional explícito. Quando alterações em vários módulos formam uma única operação de negócio, todas são confirmadas juntas ou revertidas juntas. Efeitos externos (e-mail, invalidação de sessão pós-commit) só devem ocorrer após commit quando a semântica exigir.

Nos casos de uso implementados em `application`, essa camada coordena a transação e os Services dos módulos participam da mesma unidade de trabalho. Isso não significa que toda operação transversal esteja nessa camada: a integração Agenda↔Financeiro para aulas é coordenada por `AgendaService`.

Exemplos de operações transversais:
- Inativar aluno e tratar aulas, cobranças e plano relacionados.
- Remarcar/cancelar aula e atualizar/cancelar cobrança pendente correspondente: coordenação feita diretamente por `AgendaService`, chamando `GeracaoCobrancaService` do Financeiro na mesma transação.
- Exportar/encerrar conta do titular (RF44), com serialização adequada e limpeza/invalidação conforme regras aprovadas.

Ordem de locks deve ser explícita e consistente por caso de uso (ex.: plano antes de aula; usuário/conta antes de token em fluxos de conta/token). Não manter transação aberta durante chamadas externas.

## 5. Geração mensal de cobranças

- Agendamento diário com Spring `@Scheduled`.
- Fuso horário explícito: `America/Sao_Paulo`.
- `GeracaoCobrancaAgendador` chama diretamente `GeracaoCobrancaService.gerarCobrancasMensais()` no módulo Financeiro. Não há UseCase intermediário da camada `application` nesse fluxo.
- A rotina recupera períodos que ficaram sem processamento durante indisponibilidade.
- Cálculos e regras financeiras permanecem no domínio/caso de uso.
- Constraints específicas no PostgreSQL protegem contra duplicidade.
- Não adicionar Quartz, filas ou infraestrutura distribuída no MVP.

Comportamento implementado (resumido, conforme código atual): planos mensais ativos são identificados e cada plano é processado em transação independente (`REQUIRES_NEW`). Dentro da transação do plano, são aplicados locks e revalidação de estado necessários (incluindo serialização com encerramento de conta/RF44 e lock de plano) antes de calcular/registrar cobranças; a inserção mensal é atômica/idempotente. Falha no processamento de um plano é registrada em log e agregada, sem impedir os demais; ao final, falhas agregadas sinalizam erro da execução.

## 6. Integração de e-mail

- Contrato interno `EmailSender`, com adaptadores implementados `noop`, `resend` e `smtp`, selecionados por `EMAIL_PROVIDER` e configuração correspondente. O adaptador SMTP usa `JavaMailSender`; o Resend usa a API HTTP do provedor.
- `EmailDispatcher` agenda o envio após o commit da transação; sem transação ativa, o envio ocorre imediatamente.
- Persistir token/dados primeiro e tentar enviar somente após o commit.
- Falha de envio não desfaz operação já persistida.
- Disponibilizar reenvio de verificação/recuperação.
- No MVP, não implementar broker, fila, Outbox ou retentativa automática.

Limitação aceita: a aplicação pode cair depois do commit e antes do envio, causando perda daquela tentativa. O usuário poderá solicitar novo envio. A entrega real em ambiente hospedado depende de domínio/remetente verificados, credenciais e configuração operacional; não tratar como concluída apenas pela existência dos adaptadores.

## 7. Autenticação, sessão e segurança web

- Spring Security stateful com cookie `JSESSIONID`.
- Expiração após 30 minutos de inatividade; sessões em memória via `SessionRegistry`.
- Logout invalida a sessão; reiniciar a aplicação encerra sessões existentes.
- Uma única instância do backend no MVP. JWT, Redis, sessão compartilhada e escalabilidade horizontal fora do escopo atual. Se múltiplas instâncias forem necessárias, reavaliar sessão/limitadores antes de adotá-las.

### CORS, CSRF e cookies

- CORS permite apenas origens explicitamente autorizadas e canônicas (`CORS_ALLOWED_ORIGINS`); credenciais habilitadas; wildcard proibido.
- CSRF habilitado com `CookieCsrfTokenRepository`. Cookie `XSRF-TOKEN`; header `X-XSRF-TOKEN`.
- O login/fluxos de autenticação devem garantir uso do token CSRF válido pelo cliente conforme contrato e comportamento implementado.
- `JSESSIONID` com `HttpOnly`. Na topologia hospedada homologada em 01/12/2026, `SameSite=Lax` e `Secure=true` em HTTPS; CORS permite a origem Vercel explicitamente. Não há evidência documentada de configuração explícita de `Domain`; revalidar atributos se a topologia mudar.
- CSP ainda não está definida/documentada como política aplicada. Como o Frontend e a hospedagem já estão estabelecidos, sua definição é uma pendência de endurecimento de segurança, não uma etapa bloqueada pela escolha da topologia.
- Não incluir `Idempotency-Key` na allowlist CORS do MVP sem decisão aprovada.

### Endurecimento 2.8.6

- Reautenticação sensível com limitação dedicada (memória, MVP instância única), proteção antes de BCrypt conforme implementação, e resposta 429 estável quando aplicável.
- Recuperação de senha/encerramento com serialização por locks, invalidação de sessões pós-commit e cobertura de concorrência/rollback.
- Validação rigorosa de configuração CORS no startup; headers de segurança e testes de regressão cobrindo cenários críticos.

## 8. Persistência e integridade

PostgreSQL é a fonte de verdade. Usar constraints para proteger invariantes estruturais (unicidade, chaves estrangeiras, obrigatoriedade e restrições de valores aplicáveis).

A aplicação executa os casos de uso e as regras de negócio. O banco pode aplicar constraints e proteções pontuais de integridade para impedir que dados persistidos violem invariantes já aprovadas. Não implementar fluxos de negócio ou orquestração de módulos em triggers.

### Exceção aprovada: aula cancelada definitiva

A migration V1 contém a função `impedir_reabertura_aula_cancelada()` e a trigger `trg_aula_cancelada_final`. Essa proteção impede que uma aula cujo status já seja `cancelada` volte a outro estado.

A trigger foi mantida deliberadamente como defesa de integridade no PostgreSQL, conforme decisão aprovada durante a consolidação das SPECs. Ela:

- Não substitui o caso de uso de cancelamento na aplicação.
- Não cancela cobranças nem executa operações em outros módulos.
- Não decide quando uma aula deve ser cancelada.
- Apenas rejeita uma atualização que viole a irreversibilidade do estado.
- Deve permanecer coberta por testes de integração PostgreSQL.

A aplicação deve validar a transição antes de persistir e traduzir eventual rejeição do banco em conflito de estado (409), sem expor SQL ou detalhes internos.

## 9. Testes e CI

- Testes unitários para regras de negócio isoladas.
- Testes de integração para Services, Repositories, transações, constraints e concorrência.
- Testes de API para autenticação, autorização, contratos HTTP e Problem Details.
- Testes estruturais de migrations (2.8.5) em PostgreSQL descartável.
- Testcontainers e CI validam PostgreSQL 17.11; PostgreSQL 16 não faz parte da matriz atual.
- Migrations Flyway são validadas em banco limpo/descartável; não usar H2 como substituto de PostgreSQL para persistência.
- Não usar Supabase compartilhado como banco de testes automatizados.

CI (`.github/workflows/backend-ci.yml`): lint OpenAPI com Redocly e `./mvnw --batch-mode --no-transfer-progress verify` com Java 21 e PostgreSQL 17.11/Testcontainers. A execução local de Testcontainers exige Docker acessível ao Maven; sem Docker, build `-DskipTests` não é validação completa.

## 10. Isolamento e autorização por professor

A identidade do professor deve ser resolvida no backend a partir da sessão autenticada. Não confiar em `professor_id` enviado pelo frontend como prova de autorização. Recursos pertencentes a outro professor devem ser tratados como não encontrados (404), conforme a política de segurança aprovada.

## 11. Tratamento de erros e validação

- Bean Validation para formato, obrigatoriedade e validação de entrada.
- Regras de negócio nos Services/casos de uso.
- Tratamento centralizado por `@RestControllerAdvice`.
- Respostas de erro no formato `ProblemDetail` (RFC 9457), incluindo código de erro de domínio quando aplicável.
- Não expor stack traces, detalhes internos ou dados sensíveis ao cliente.

## 12. Decisões relacionadas e pendências

Registros detalhados: SDA-001 a SDA-010, D-012 a D-016 e decisões funcionais no Notion. As SDAs são decisões arquiteturais; D-015/D-016 são decisões funcionais. As cópias versionadas das SDAs devem permanecer sincronizadas em `docs/sdas/` e no Notion. D-014 complementa SDA-006: sessão HTTP stateful no MVP, `JSESSIONID`, 30 min inatividade, armazenamento em memória e instância única; tabela `SESSAO` legada não é usada pela aplicação.

Pendências deliberadas / dependentes de ambiente:
- **E-mail:** o envio/recebimento real via Resend foi confirmado na homologação publicada, com mensagem observada de `onboarding@resend.dev`. Isso não comprova domínio/remetente próprio verificado. A validação operacional do SMTP Gmail continua pendente; credenciais e observabilidade também precisam ser verificadas no ambiente em que forem adotadas.
- **CSP:** política ainda não definida/aplicada; avaliar agora que Frontend e hospedagem estão estabelecidos.
- **Escalabilidade horizontal:** Redis, sessão distribuída e limitadores distribuídos permanecem fora do escopo do MVP de instância única; reavaliar somente se houver necessidade de múltiplas instâncias.
- **Integração e hospedagem:** Docker/Compose/CI e publicação de imagem foram integrados anteriormente (PRs #64 e #65). O MVP foi posteriormente publicado com Frontend Vercel, Backend Render e PostgreSQL Supabase; integração real e homologação manual complementar estão registradas no [runbook](../development/DEPLOYMENT-DOCKER-CD.md) e no [registro Gate 2](../development/GATE-2-INTEGRATION-RECORD.md). Essa evidência é datada de 01/12/2026 e não garante disponibilidade contínua.
- **Evidência E2E:** a auditoria de 25/11/2026 é uma fotografia histórica anterior à homologação publicada; seus achados devem ser reavaliados contra a `main` atual antes de serem tratados como defeitos ainda abertos. Consulte o [relatório](../testing/E2E-AUDIT-2026-11-25.md).

Essas pendências não autorizam antecipar ferramentas ou ampliar o escopo do MVP.
