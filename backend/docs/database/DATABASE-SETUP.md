# Configuração do banco de desenvolvimento

## Ambiente padrão

O ambiente padrão do Backend é o projeto Supabase dedicado ao desenvolvimento da equipe. Ele contém PostgreSQL convencional e é acessado pela aplicação Spring Boot via JDBC.

O projeto de desenvolvimento deve ser separado de qualquer futuro banco de produção. Utilize exclusivamente dados fictícios.

## Obter os dados de conexão

Solicite à pessoa responsável pelo Supabase de desenvolvimento:

- Host e porta da conexão aprovada.
- Nome do banco.
- Nome do usuário correspondente ao método de conexão.
- Senha individual ou compartilhada de desenvolvimento, distribuída por canal privado.
- Confirmação de que a conexão JDBC é permitida na rede utilizada.

O Supabase oferece conexão direta e poolers. A conexão direta é preferível quando a rede suporta IPv6. Em redes IPv4 ou restritas, use o Session Pooler quando indicado pelo painel do projeto.

Para a aplicação Java, a URL precisa ser JDBC:

```properties
DB_URL=jdbc:postgresql://HOST:PORTA/postgres?sslmode=require
DB_USERNAME=USUARIO
DB_PASSWORD=SENHA
```

Substitua os valores pelos dados exatos do painel. No Session Pooler, o formato do nome de usuário pode ser diferente do usuário da conexão direta. Não adivinhe esses valores.

Não use Transaction Pooler para executar migrations Flyway que dependam de comportamento de sessão.

## Configurar o Backend

1. Copie `.env.example` para `.env` na pasta `backend`.
2. Preencha as variáveis de conexão.
3. Inicie a aplicação pela IDE ou Maven.
4. O Spring Boot carrega o arquivo `.env` local quando presente.
5. O arquivo `.env` é ignorado pelo Git e nunca deve ser enviado em commits.

Variáveis do ambiente da máquina/IDE têm precedência sobre os valores do arquivo local.

## Migrations e banco compartilhado

Flyway mantém o histórico de alterações do schema no repositório. Por padrão, a execução automática do Flyway fica desativada para evitar que qualquer inicialização da API altere o schema compartilhado. A pessoa autorizada a aplicar uma migration deve definir temporariamente `FLYWAY_ENABLED=true` e fornecer as credenciais de migration quando forem separadas. Antes de aplicar uma migration ao banco compartilhado:

- Revise o SQL e confira sua aderência à A14.
- Coordene a aplicação com a equipe.
- Confirme que a migration não apaga ou altera dados de forma destrutiva.
- Não altere arquivos de migration que já tenham sido aplicados.
- Não execute testes que limpem ou recriem tabelas no Supabase compartilhado.

A política final de credenciais separadas para runtime e migrations será concluída quando os papéis do projeto Supabase forem configurados. Não utilize uma chave administrativa como credencial padrão da aplicação.

## Problemas comuns

- **Falha de autenticação:** confira usuário e senha, incluindo o formato de usuário exigido pelo pooler.
- **Falha de conexão/timeout:** confira host, porta, conectividade da rede e método de conexão.
- **Erro de SSL:** mantenha `sslmode=require` na URL JDBC quando exigido pelo Supabase.
- **Variável ausente:** confirme que o arquivo se chama exatamente `.env`, está na pasta `backend` e contém as três variáveis obrigatórias.
- **Erro de schema:** não tente resolver criando tabelas manualmente; confira o estado das migrations e peça revisão.

## Segurança

Nunca:
- versione o arquivo `.env`;
- compartilhe senha ou connection string em canais públicos;
- use dados pessoais reais;
- utilize credenciais de produção no ambiente de desenvolvimento;
- utilize credenciais administrativas como credenciais permanentes do Backend.
