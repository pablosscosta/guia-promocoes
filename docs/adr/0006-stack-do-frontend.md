# 0006. Stack do frontend

- **Status:** aceita
- **Data:** 2026-11-27

## Contexto

O frontend original em Vue tinha fluxos quebrados, tipagem fraca (`any`) e nenhum teste, e precisaria ser praticamente reescrito. O padrão dos meus outros projetos, incluindo o portfólio, é React com TypeScript.

## Decisão

| Escolha | Por quê |
|---|---|
| **React 19 + TypeScript strict** (com `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`) | Mesmo padrão dos outros projetos; tipos estritos pegam erros antes do teste. |
| **Vite** | Build e servidor de desenvolvimento rápidos, sem configuração extra. |
| **React Router** | Rotas com filtros na URL (`?bairro=…&hoje=1`): listas filtradas podem ser compartilhadas e recarregadas. |
| **TanStack Query** | Cache, estados de carregamento e erro, e invalidação depois de editar, sem reescrever isso à mão em cada tela. |
| **Tailwind CSS 4** | Tokens de cor num só lugar (`styles.css`) e visual consistente sem uma biblioteca de componentes. |
| **Vitest + Testing Library + MSW** | Testes pelo comportamento do usuário; o MSW intercepta o HTTP de verdade, então o cliente da API (inclusive a renovação de token) também é testado. |

Não há biblioteca de estado global (o estado do servidor fica no TanStack Query e o resto é local), de formulários (formulários não controlados lidos com `FormData`) nem de máscara (o campo de moeda é próprio e usa `Intl`).

## Alternativas

- **Manter o Vue:** mostraria variedade de stack, mas o código precisaria ser refeito de qualquer forma e destoaria do padrão dos outros projetos.
- **`fetch` puro com hooks próprios:** menos uma dependência, mas com cache, cancelamento e invalidação escritos à mão.
- **Mocks do Vitest no lugar do MSW:** testariam detalhes de implementação, e não as requisições que o app realmente faz.

## Consequências

- O TypeScript fica na versão 6.0 até o `typescript-eslint` suportar a 7.0, para não perder o lint com informação de tipos.
- Os textos da interface ficam em `src/i18n/messages.ts`, o que facilita uma tradução futura sem acrescentar uma biblioteca de i18n agora.
