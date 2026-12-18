# 0009. Identidade visual: formalizar a que já está no produto

- **Status:** aceita
- **Data:** 2026-12-18

## Contexto

O Guia nasceu com uma identidade de fato: tokens de cor em `frontend/src/styles.css` (verde-petróleo e âmbar), a fonte do sistema e um favicon de etiqueta de preço. Ela já aparece nas telas, no GIF e nos posters da demonstração e no card do portfólio, mas não estava documentada. Sem um guia, cada tela nova reinventa cores e textos, e o projeto não tinha uma frase única de posicionamento (o README, o portfólio e o app descreviam o produto de jeitos diferentes).

A avaliação de design feita no onboarding concluiu que a identidade atual combina com o assunto e tem bom contraste; os problemas de imagem encontrados estão no uso (espaços reservados de imagem, cabeçalho no celular), não na paleta.

## Decisão

Formalizar a identidade atual, sem mudar cores nem fontes, no [guia de marca](../marca.md):

- Posicionamento em duas frases: uma para quem conhece o projeto ("Template open source de guia de promoções locais…") e uma para quem usa a instância ("Promoções em {cidade}…").
- Tom de voz direto, local e prestativo, com exemplos de botão, erro e tela vazia.
- Paleta com papéis e contraste conferido; `styles.css` continua sendo a única fonte das cores no código.
- Fonte do sistema como única família.
- O favicon de etiqueta de preço como ícone do produto.

## Alternativas

- **Renovar a identidade** (nova paleta, fonte própria e logo): daria uma cara mais autoral, mas obrigaria a refazer os tokens, regravar o GIF e os posters e atualizar o card do portfólio, sem resolver os problemas reais, que estão no uso dos elementos.

## Consequências

- Telas novas seguem o guia; uma cor nova entra primeiro em `styles.css` e no `marca.md`, com o contraste conferido.
- O README, o portfólio e a prévia de link (Open Graph) usam a frase de posicionamento do guia.
- A fonte do sistema muda de aparelho para aparelho; é o custo de não depender de servidor de fontes.
