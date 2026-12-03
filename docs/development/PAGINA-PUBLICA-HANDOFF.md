# Handoff — Página pública e foto de perfil

Este documento resume o que está pronto na branch e o que falta para concluir a
integração real de upload de imagem com as credenciais do projeto.

## Escopo

- Página pública: `/p/:slug`.
- Editor administrativo da página pública: `/app/pagina-publica`.
- Foto de perfil/avatar do professor.
- Nenhum fluxo de aluno, login, agenda, financeiro ou painel foi alterado.

## O que está pronto

- Layout público com hero, conteúdos, modalidades, valores, contato e rodapé.
- Avatar circular com foto e `object-cover`.
- Fallback automático para as iniciais quando:
  - o perfil não tem foto;
  - a URL está vazia;
  - a imagem falha ao carregar (`onError`).
- Campo **“Foto de perfil (URL)”** no editor da página pública, com:
  - prévia circular;
  - botão **Remover foto**;
  - validação de URL `http`/`https`;
  - limite de 1000 caracteres;
  - atualização da prévia local.
- Upload preparado no editor:
  - seletor de arquivo JPEG, PNG ou WebP;
  - validação de tipo e tamanho (até 5 MB) no cliente;
  - estado de envio com feedback visual;
  - mensagem de erro amigável e botão **Tentar novamente**;
  - bloqueio do botão **Publicar** durante o upload;
  - preenchimento automático de `fotoUrl` com a URL devolvida pelo back-end.
- Endpoint autenticado `POST /api/v1/publico/perfil/foto` (`multipart/form-data`, campo `arquivo`) preparado para o storage real:
  - valida tamanho e assinatura real JPEG/PNG/WebP no back-end;
  - delega para a interface injetável `FotoStorage`;
  - valida que a URL devolvida é `http`/`https` com host;
  - devolve `{ "fotoUrl": "..." }`;
  - enquanto o storage não estiver configurado, responde `503` com `FOTO_STORAGE_INDISPONIVEL`.
- Publicação pelo snapshot existente `POST /api/v1/publico/perfil/publicacao`.
- Página pública consumindo `GET /api/v1/publico/{slug}`.

## Contrato da foto

- Campo: `fotoUrl`.
- Tipo: string ou `null`.
- Tamanho máximo: 1000 caracteres.
- Formatos aceitos: URL `http` ou `https` com host válido.
- O campo é **opcional** no snapshot para manter compatibilidade com payloads antigos.
- `fotoUrl: null` ou campo ausente remove a foto e a página volta a exibir as iniciais.
- Nenhum binário é armazenado no banco. Apenas a URL pública é persistida.

## Back-end alterado

- Migration: `backend/src/main/resources/db/migration/V8__add_profile_photo_url.sql`
  - cria `perfil_publico.foto_url VARCHAR(1000)` anulável.
- Entidade: `PerfilPublico`.
- DTOs:
  - `PublicProfilePublicationRequest`;
  - `PublicProfileResponse`;
  - `PublicPageResponse`;
  - `FotoPerfilUploadResponse` (novo, resposta do upload).
- Deserializer do snapshot: permite `fotoUrl` opcional e continua rejeitando campos desconhecidos.
- Serviço: `PerfilPublicoService` valida e normaliza a URL.
- **Novo** `FotoPerfilService`: valida arquivo, assinatura e URL devolvida; chama `FotoStorage`.
- **Nova** interface `FotoStorage` e exceção `FotoStorageException`.
- **Novo** `FotoStorageNaoConfigurado`: implementação padrão que responde `503` até o storage real existir.
- **Novo** endpoint `POST /api/v1/publico/perfil/foto` em `PerfilPublicoController`.
- `application.properties`: limite de multipart em 5 MB por arquivo e 6 MB por requisição.
- `GlobalExceptionHandler`/`ErrorCodes`: resposta `413 PAYLOAD_TOO_LARGE` para arquivos acima do limite.
- OpenAPI: `docs/api/openapi.yaml`.
- SPEC: `docs/specs/pagina-publica.md`.
- Testes de contrato/publicação e `FotoPerfilServiceTest` com storage mockado.

## O que falta com as credenciais

O fluxo já está preparado e testado com mocks. O upload real depende apenas de
implementar o provedor de storage e configurar as credenciais no ambiente.

Pontos exatos marcados com `TODO(storage)`:

- `frontend/src/pages/public-page/PublicEditorPage.tsx`
  - função `handlePhotoUpload`: é o ponto exato da chamada real. Hoje ela chama
    `uploadPublicProfilePhoto` e grava a URL retornada em `fotoUrl`.
- `frontend/src/services/api/public-page.ts`
  - `uploadPublicProfilePhoto`: envia `multipart/form-data` para
    `POST /publico/perfil/foto`.
- `backend/src/main/java/br/com/compasso/pagina_publica/storage/FotoStorage.java`
  - implementar o provedor real (S3, Supabase Storage etc.).
- `backend/src/main/java/br/com/compasso/pagina_publica/storage/FotoStorageNaoConfigurado.java`
  - substituir/remover o bean padrão ao registrar a implementação real. Se houver
    mais de uma implementação, marcar a real com `@Primary`.
- `backend/src/main/java/br/com/compasso/pagina_publica/service/FotoPerfilService.java`
  - opcional: restringir a URL final ao host/CDN permitido, além da validação
    `http`/`https` já existente.
- `backend/src/main/java/br/com/compasso/pagina_publica/entity/PerfilPublico.java`
  - campo `fotoUrl`: persistir somente a URL pública.
- `backend/src/main/java/br/com/compasso/pagina_publica/dto/PublicProfilePublicationRequest.java`
  - contrato: não trafegar credenciais.
- `backend/src/main/resources/db/migration/V8__add_profile_photo_url.sql`
  - banco guarda URL, nunca binário ou segredo.

Passos sugeridos:

1. Escolher o provedor de storage/bucket.
2. Configurar as credenciais **somente no ambiente**, nunca no Git:
   - nomes sugeridos: `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ENDPOINT`,
     `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`;
   - não usar variáveis `VITE_*` para chaves secretas, pois elas entram no bundle.
3. Implementar `FotoStorage.armazenar(...)` com o provedor escolhido e remover ou
   desativar `FotoStorageNaoConfigurado`.
4. Manter o campo de URL manual para compatibilidade e como fallback operacional.
5. Validar no back-end que a URL final usa `http`/`https` e, se possível, pertence
   ao host permitido.
6. Testar:
   - foto válida aparece no avatar;
   - URL quebrada cai nas iniciais;
   - remover foto volta às iniciais;
   - perfil sem foto continua funcionando;
   - upload acima do limite e tipo inválido são rejeitados;
   - falha do storage mostra mensagem amigável e permite tentar novamente.
7. Revisar Termos de Uso e Política de Privacidade antes de produção:
   - a cláusula 7.5 atual afirma que não há envio de fotos;
   - imagem externa pode expor o IP do visitante ao host da imagem;
   - documentos legais são versionados, então a alteração precisa de nova versão e
     revisão do fluxo de aceite.

## Migration no banco

O ambiente local usa `FLYWAY_ENABLED=false` e `ddl-auto=validate`. A migration V8
precisa ser aplicada com um usuário dono da tabela/credencial de migração antes de
subir o back-end.

SQL:

```sql
ALTER TABLE perfil_publico
    ADD COLUMN IF NOT EXISTS foto_url VARCHAR(1000);
```

Não usar o usuário de runtime para DDL e não registrar credenciais no repositório.

## Git — repositório e branch

Repositório de referência:

```text
https://github.com/IsaqueCarlos28/Compasso
```

O nome pedido, `pagina publica by lise`, contém espaços e **não é um nome de branch
válido no Git**. O equivalente válido é:

```text
pagina-publica-by-lise
```

Criar a branch a partir da `main`:

```bash
git clone https://github.com/IsaqueCarlos28/Compasso.git
cd Compasso
git switch main
git pull origin main
git switch -c pagina-publica-by-lise
```

Se receber o patch gerado neste handoff:

```bash
git am caminho/para/pagina-publica-by-lise.patch
```

Se o patch não incluir metadados de commit:

```bash
git apply caminho/para/pagina-publica-by-lise.patch
```

Depois de concluir a integração e testar:

```bash
git status
git add <arquivos>
git commit -m "feat(pagina-publica): concluir foto de perfil e handoff"
git push -u origin pagina-publica-by-lise
```

Abrir o Pull Request da branch `pagina-publica-by-lise` para `main`.

## Comandos de validação

Back-end:

```bash
cd backend
./mvnw -DskipTests test-compile
./mvnw test
```

Front-end:

```bash
cd frontend
npm run typecheck
npm run lint
npx vitest run --no-file-parallelism
npm run build
```

## Checklist antes do merge

- [ ] Migration V8 aplicada no banco de destino.
- [ ] Credenciais de storage configuradas apenas no ambiente.
- [ ] Upload real ou URL assinada funcionando.
- [ ] Avatar com foto validado em desktop e mobile.
- [ ] Fallback de iniciais validado para ausência e erro de imagem.
- [ ] Nenhum segredo, `.env` ou credencial commitado.
- [ ] Termos de Uso e Política de Privacidade revisados.
- [ ] Testes de back-end e front-end verdes.
