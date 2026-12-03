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
  - `PublicPageResponse`.
- Deserializer do snapshot: permite `fotoUrl` opcional e continua rejeitando campos desconhecidos.
- Serviço: `PerfilPublicoService` valida e normaliza a URL.
- OpenAPI: `docs/api/openapi.yaml`.
- SPEC: `docs/specs/pagina-publica.md`.
- Testes de contrato e publicação atualizados.

## O que falta com as credenciais

O upload real não foi implementado porque depende de storage/bucket e credenciais
externas. O campo e o contrato já estão preparados.

Pontos exatos marcados com `TODO(storage)`:

- `frontend/src/pages/public-page/PublicEditorPage.tsx`
  - bloco visual da foto: adicionar seletor de arquivo/upload e gravar em `fotoUrl`
    a URL retornada pelo storage.
- `backend/src/main/java/br/com/compasso/pagina_publica/entity/PerfilPublico.java`
  - campo `fotoUrl`: persistir somente a URL pública.
- `backend/src/main/java/br/com/compasso/pagina_publica/dto/PublicProfilePublicationRequest.java`
  - contrato: não trafegar credenciais.
- `backend/src/main/java/br/com/compasso/pagina_publica/service/PerfilPublicoService.java`
  - validação: quando existir upload, validar também a origem confiável da URL.
- `backend/src/main/resources/db/migration/V8__add_profile_photo_url.sql`
  - banco guarda URL, nunca binário ou segredo.

Passos sugeridos:

1. Escolher o provedor de storage/bucket.
2. Configurar as credenciais **somente no ambiente**, nunca no Git:
   - nomes sugeridos: `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ENDPOINT`,
     `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`;
   - não usar variáveis `VITE_*` para chaves secretas, pois elas entram no bundle.
3. Implementar uma das opções:
   - endpoint autenticado no back-end para receber a imagem, validar MIME/tamanho,
     enviar ao bucket e devolver a URL pública; ou
   - endpoint autenticado que devolve URL assinada de upload e o front-end envia
     o arquivo diretamente ao storage.
4. No editor, adicionar o seletor de arquivo no bloco marcado com `TODO(storage)` e
   preencher `fotoUrl` com a URL retornada.
5. Manter o campo de URL manual, se desejado, para compatibilidade.
6. Validar no back-end que a URL final usa `http`/`https` e pertence ao host permitido.
7. Testar:
   - foto válida aparece no avatar;
   - URL quebrada cai nas iniciais;
   - remover foto volta às iniciais;
   - perfil sem foto continua funcionando;
   - upload acima do limite e tipo inválido são rejeitados.
8. Revisar Termos de Uso e Política de Privacidade antes de produção:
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
