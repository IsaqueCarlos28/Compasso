# Checklist de segurança para desenvolvimento

- [ ] Nenhum segredo, `.env` ou `.env.enc` versionado.
- [ ] Arquivo `.env.enc` distribuído somente a integrantes autorizados; senha compartilhada por canal separado.
- [ ] Credenciais e arquivo criptografado rotacionados quando houver desligamento de integrante ou suspeita de exposição.
- [ ] Nenhum dado pessoal real em testes, fixtures, logs ou screenshots.
- [ ] Autenticação e autorização verificadas no servidor, não apenas na interface.
- [ ] Validação de entrada e tratamento seguro de erros.
- [ ] Menor privilégio para usuários, tokens e serviços.
- [ ] CORS, cookies, sessão e headers definidos conforme arquitetura.
- [ ] Dependências e imagens de container verificadas.
- [ ] Logs sem tokens, senhas ou dados pessoais desnecessários.
- [ ] Migrações revisadas e testadas em banco descartável.
- [ ] Fluxos críticos cobertos por testes.
- [ ] Backup, retenção e recuperação definidos antes de produção.
