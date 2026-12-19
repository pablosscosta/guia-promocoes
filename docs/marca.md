# Guia de marca

A identidade do Guia de Promoções: posicionamento, tom de voz e identidade visual. As cores daqui são as mesmas dos tokens em [`frontend/src/styles.css`](../frontend/src/styles.css), que é o único lugar do código onde elas são definidas. A decisão está registrada na [ADR 0009](adr/0009-identidade-visual.md).

## Posicionamento

O produto tem dois públicos, e cada um recebe uma frase.

- **Quem conhece o projeto** (README, portfólio, prévia de link):
  > Template open source de guia de promoções locais: estabelecimentos publicam suas ofertas e o público encontra o que vale hoje, perto de casa. A cidade é configuração e dados, não código.
- **Quem usa uma instância** (página inicial do app):
  > Promoções em {cidade}. Encontre as ofertas dos estabelecimentos da sua região, todos os dias.

O nome é sempre **Guia de Promoções**, com "P" maiúsculo. Numa instância, o nome do site vem de `SITE_NAME` e a cidade é acrescentada pelo app ("Guia de Promoções - Santarém"); por isso o `SITE_NAME` não deve repetir a cidade.

## Tom de voz

**Direto, local e prestativo.** Fala como um vizinho que conhece o comércio do bairro: diz o que vale, quanto custa e quando, sem exagero.

| Situação | Assim | Não assim |
|---|---|---|
| Botão | "Ver todas as promoções" | "Descubra ofertas imperdíveis!" |
| Erro | "Não foi possível carregar os dados." + "Tentar de novo" | "Ops! Algo deu muito errado 😢" |
| Tela vazia | "Nenhuma promoção válida hoje. Veja as próximas na lista completa." | "Nada por aqui." |

Regras:
- Diga o fato e o próximo passo; nunca só o problema.
- Nada de "imperdível", "a melhor", "revolucionário" ou pontos de exclamação em série.
- Datas e preços sempre no formato da região (`Intl`), nunca escritos à mão.
- Todos os textos ficam em [`frontend/src/i18n/messages.ts`](../frontend/src/i18n/messages.ts).

## Cores

A paleta nasce do assunto: o **verde-petróleo** lembra a água do rio e dá a base calma e confiável; o **âmbar** é a cor de etiqueta de preço e marca o que pede atenção.

| Nome | Token | Hex | Papel |
|---|---|---|---|
| Petróleo | `brand-700` | `#0f766e` | Cor da marca: nome no cabeçalho, botões principais, preços, links |
| Petróleo escuro | `brand-800` | `#115e59` | Texto sobre fundos claros da marca; hover |
| Petróleo claro | `brand-50` / `brand-100` | `#f0fdfa` / `#ccfbf1` | Fundos de item ativo e de selos |
| Âmbar | `accent-500` | `#f59e0b` | Destaque: faixa de demonstração e chamada para o lojista (sempre com texto `ink`) |
| Tinta | `ink` | `#1c1917` | Texto principal |
| Cinza quente | `muted` | `#57534e` | Texto secundário |
| Linha | `line` | `#e7e5e4` | Bordas e divisórias |
| Superfície | `surface` | `#fafaf9` | Fundo da página (os cartões são brancos) |
| Erro | `danger` / `danger-soft` | `#b91c1c` / `#fef2f2` | Mensagens de erro e ações destrutivas |

Contraste conferido (WCAG, texto pede 4,5:1):

| Combinação | Contraste |
|---|---|
| `brand-700` sobre branco (e branco sobre `brand-700`) | 5,47:1 |
| `brand-800` sobre `brand-50` | 7,27:1 |
| `ink` sobre `accent-500` | 8,14:1 |
| `muted` sobre `surface` | 7,30:1 |
| `danger` sobre `danger-soft` | 5,91:1 |

Restrições: `brand-600` (3,74:1) serve só para o contorno de foco, que pede 3:1, e nunca para texto; o âmbar nunca é cor de texto sobre branco.

## Tipografia

Uma família só: a **fonte do sistema** (`ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif`). Ela carrega na hora, sem pedir nada a servidores de fontes, e fica familiar em cada aparelho.

- Títulos em negrito (`font-bold`) ou seminegrito (`font-semibold`).
- O preço promocional é o maior texto do card, em `brand-700` e negrito; o preço normal fica menor, em `muted` e riscado.

## Ícone

Uma **etiqueta de preço** com furo, em traço branco sobre um quadrado arredondado em `brand-700` ([`frontend/public/favicon.svg`](../frontend/public/favicon.svg)).

- Legível a 16 px e funciona em uma cor só (o traço sozinho, em `brand-700`, sobre fundo claro).
- Não acrescente texto, sombra nem degradê ao ícone.

## Prévia de link

Quem compartilha o link do app vê a prévia definida no [`index.html`](../frontend/index.html): título "Guia de Promoções", a frase de quem conhece o projeto e a imagem [`og-image.png`](../frontend/public/og-image.png) (1200×630). O título não leva a cidade porque o `index.html` é estático e a cidade só chega pela API.

A imagem nasce de [`marca/og-image.html`](marca/og-image.html), com as cores e o ícone daqui. Depois de mudar o HTML, regere o PNG (na raiz do repositório, com o Google Chrome ou o Chromium instalado):

```bash
google-chrome --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot=frontend/public/og-image.png "file://$PWD/docs/marca/og-image.html"
```

O endereço absoluto da imagem vem da variável de build `VITE_SITE_URL` (no `render.yaml`).

## Imagens e demonstração

- Prints, GIF e vídeo usam só os dados fictícios do pacote de Santarém; nunca dados de comércios reais.
- A demonstração é gravada a partir do app de verdade ([`docs/demo/`](demo/)); se a interface mudar, regrave em vez de editar a imagem.
