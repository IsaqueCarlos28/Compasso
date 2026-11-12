# PostgreSQL local (opcional)

O uso de PostgreSQL local é uma alternativa individual. Não é necessário para desenvolver o Backend: o ambiente padrão da equipe é o Supabase de desenvolvimento.

## Requisitos

- Uma instalação PostgreSQL compatível com a versão principal adotada pelo projeto Supabase.
- Um banco vazio criado localmente.
- Credenciais locais próprias.

A instalação pode ser feita por um instalador, pacote do sistema ou distribuição portátil, conforme as permissões da máquina. Docker não é obrigatório.

## Configuração

Crie um arquivo `.env` na pasta `backend` com os dados locais:

```properties
DB_URL=jdbc:postgresql://localhost:5432/compasso
DB_USERNAME=SEU_USUARIO_LOCAL
DB_PASSWORD=SUA_SENHA_LOCAL
FLYWAY_ENABLED=true
```

Use credenciais locais próprias. Não reutilize credenciais do Supabase ou de produção.

Inicie a aplicação normalmente. Em banco local individual, você pode habilitar Flyway com `FLYWAY_ENABLED=true`; ele preparará o schema vazio a partir do histórico versionado. No Supabase compartilhado, utilize o perfil `migration` e credenciais separadas conforme DATABASE-SETUP.md.

## Observações

- A versão principal do PostgreSQL local deve corresponder à versão definida para o projeto.
- Não crie ou altere o schema manualmente.
- Não use dados reais.
- Se houver divergência de comportamento entre o PostgreSQL local e o Supabase, reproduza o problema na versão oficial de PostgreSQL usada pelo projeto.
