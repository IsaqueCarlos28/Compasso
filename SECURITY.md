# Política de segurança

## Reportar vulnerabilidades

Não publique detalhes de vulnerabilidades, credenciais ou dados pessoais em Issues públicas.

Como o repositório é privado, comunique imediatamente os responsáveis pelo projeto por um canal privado acordado pela equipe. Inclua:
- descrição e impacto potencial;
- passos mínimos para reproduzir, sem dados reais;
- componente/versão afetada;
- mitigação conhecida, se houver.

## Regras obrigatórias
- Nunca commitar `.env`, `.env.enc`, tokens, senhas, chaves privadas, certificados ou credenciais.
- Distribuir `.env.enc` somente a integrantes autorizados por canal privado; transmitir a senha por canal separado.
- Ao remover alguém da equipe ou suspeitar de exposição, rotacionar as credenciais do Supabase e gerar/distribuir um novo `.env.enc` com uma nova senha.
- Nunca incluir dados pessoais reais de alunos, responsáveis ou professores em código, logs, fixtures ou screenshots.
- Usar variáveis de ambiente/secret manager nos ambientes.
- Aplicar menor privilégio em tokens, contas e serviços.
- Manter dependências atualizadas e revisar alertas.
- Não registrar payloads sensíveis em logs.
- Em caso de segredo exposto: revogar/rotacionar imediatamente; remover do histórico não substitui a rotação.

## Escopo
Esta política será complementada quando autenticação, hospedagem, ambientes e tratamento de dados estiverem formalizados.
