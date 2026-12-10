# Padrões visuais do Frontend — Compasso

## Tokens, camadas CSS e tema

- Tokens semânticos: definidos em `src/styles.css` em `:root` e `:root[data-theme='escuro']` (cores, foco, tipografia, superfícies).
- Camadas CSS: `@layer base` para resets/elementos HTML, `@layer components` para padrões reutilizáveis (`.btn`, `.input`, `.card`, `.notice`, `.skip-link` etc.) e utilitários Tailwind/utilitários próprios na camada de utilities.
- Tema global: `ThemeProvider` em `src/theme/ThemeProvider.tsx` é a fonte única de estado; `useTheme` consome o contexto. Evite estado local de tema em componentes.
- Regra: não sobrescrever utilitários/componentes com seletores de elemento fora de `@layer base`; prefira tokens semânticos e classes/componentes compartilhados.


Esses padrões são a referência compartilhada para componentes e páginas do Frontend. O guia operacional está em [Desenvolvimento do Frontend](../operations/FRONTEND-DEVELOPMENT.md).
