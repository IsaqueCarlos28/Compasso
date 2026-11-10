# Regras de desenvolvimento

## Princípios
1. Simplicidade adequada ao escopo acadêmico; evitar overengineering.
2. Separação clara de responsabilidades, sem camadas artificiais.
3. Código legível, nomes explícitos e funções/classes com responsabilidade coesa.
4. Validar entradas na fronteira do sistema.
5. Tratar erros de forma previsível, sem vazar detalhes internos ou dados sensíveis.
6. Considerar acessibilidade, responsividade e privacidade desde o início.

## Qualidade
- Testar regras de negócio e fluxos críticos.
- Preferir testes determinísticos e independentes de serviços externos.
- Testes de integração devem usar ambiente isolado e dados fictícios.
- Não reduzir cobertura ou remover testes sem justificativa documentada.
- Não ignorar avisos de compilação, lint ou segurança sem explicar.

## Dependências
Antes de adicionar uma dependência, avaliar se a funcionalidade já existe na plataforma ou stack. Registrar a justificativa quando o impacto for relevante.

## Banco de dados
- Mudanças de schema devem ser versionadas por migrações.
- Validar o modelo com PostgreSQL e testes de integração quando a infraestrutura estiver definida.
- Não editar schema de produção manualmente.
- Não incluir dumps com dados reais no Git.

## Commits e branches
Seguir Conventional Commits e os padrões descritos em `CONTRIBUTING.md`.
