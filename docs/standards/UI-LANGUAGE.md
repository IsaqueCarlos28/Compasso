# Referência editorial da interface — Compasso

Vale para todo texto visível ao usuário no frontend, inclusive `aria-label` e mensagens de erro.
Público: professores de música, sem conhecimento de tecnologia ou de rotinas administrativas.

Português do Brasil, frases curtas, tom respeitoso. Sem infantilizar e sem abreviações (`venc.`, `pgto.`, `(s)`).

## Termos preferidos

| Evitar na interface | Preferir |
|---|---|
| token | código recebido por e-mail |
| slug | final do link da página |
| sessão, autenticação, login | acesso, entrar |
| status | situação |
| baixa, baixar cobrança | registrar pagamento |
| plano | contratação |
| CSV (sozinho) | planilha (arquivo CSV) |
| CTA, analytics, taxa de conversão | botão do WhatsApp, visitas que viraram clique |
| catálogo interno | sua lista de modalidades |
| armazenamento local | neste navegador |
| vigente | atual |
| operação, solicitação | a ação concreta ("salvar", "agendar", "pedido") |
| API, backend, endpoint, payload, HTTP, PATCH/POST, UUID | não usar; dizer o que aconteceu |

Identificadores e códigos internos (`PENDENTE`, IDs) nunca aparecem na tela.

## Termos de negócio que devem ser preservados

- **Aula** (compromisso na agenda) e **contratação** (acordo de cobrança com o aluno).
- **Modalidade** (lista interna) e **serviço publicado** (cópia independente na página pública).
- Aluno **ativo**, **inativo** e **anonimizado**. "Anonimizar" é mantido; explique a consequência junto.
- Cobrança **paga**, **pendente**, **em atraso** e **cancelada**.
- Aula **agendada**, **dada**, **falta** e **cancelada**.
- **Rascunho** e página **publicada**.
- **Desativar/inativar** (reversível, mantém histórico) não é **excluir**.
- **CNPJ**, **razão social**, **cookies** e **IP** permanecem por precisão legal.

## Padrões de mensagem

- **Erro:** o que não foi feito, o motivo (só se for conhecido) e o próximo passo. "Não foi possível salvar a contratação. Tente novamente." Não invente causa.
- **Sucesso:** o resultado, curto. "Pagamento registrado."
- **Confirmação:** a consequência e se pode ser desfeita; o botão repete a ação ("Confirmar cancelamento").
- **Vazio:** o que ainda não existe e como começar. "Este aluno ainda não tem contratação."
- **Carregando:** "Carregando contratações...".

Informação essencial não fica só em dica flutuante ou placeholder.
