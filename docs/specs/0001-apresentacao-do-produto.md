# Spec 0001: Apresentação do produto

- **Status:** implementada
- **Item do roadmap:** Apresentação do produto (avaliação de design de 18/12/2026)

## Objetivo

Fazer o app parecer um produto acabado para quem chega pela demonstração ou por um link compartilhado, seguindo o [guia de marca](../marca.md). Hoje os cards são dominados por um espaço reservado de imagem, o desconto não aparece, a tela de erro perde a marca quando a API cai, o cabeçalho ocupa três linhas no celular, o link compartilhado não tem prévia e os dias da semana aparecem um a um. Deu certo quando cada critério abaixo for verificado no app local e o link da demonstração gerar prévia.

Só frontend: a API não muda.

## Comportamento atual

- `PromotionCard` e `EstablishmentCard` sempre mostram o `ImagePlaceholder` (16:9, "Imagem do produto"/"Foto do estabelecimento"); a página do estabelecimento também, em 16:9 (21:9 no desktop). Nenhum modelo tem foto ainda.
- O card mostra preço normal riscado e preço promocional, sem percentual.
- `RegionProvider`: se `/api/config/` falha, mostra só o `ErrorState` genérico, sem cabeçalho nem nome do produto. O `queryClient` desiste após 2 tentativas (~3 s), pouco para uma API do Render acordando (~1 min).
- Cabeçalho no celular: nome do site ("Guia de Promoções - Santarém") e botão "Menu" quebram em linhas separadas; o ícone só existe no favicon.
- `index.html` só tem `description` genérica; sem Open Graph.
- `PromotionSchedule` lista os dias: "seg., ter., qua., qui. e sex.".

## Novo comportamento

**Cards e página do estabelecimento**
- **Dado** uma promoção (sem foto, como todas hoje) **quando** o card aparece **então** não há espaço reservado de imagem; o card começa pelo título.
- **Dado** a página de um estabelecimento **quando** ela abre **então** o topo tem uma faixa baixa decorativa em tons da marca (com o ícone de etiqueta), no lugar do retângulo 16:9.
- **Dado** preço normal 19,00 e promocional 15,00 **quando** o card aparece **então** mostra um selo "-21%" (formatado por `Intl`, arredondado para o inteiro mais próximo) e o leitor de tela ouve "21% de desconto".
- **Dado** só preço promocional, ou promocional ≥ normal, ou desconto que arredonda para 0% **então** não há selo.

**Dias da semana**
- **Dado** seg. a sex. **então** "seg. a sex.".
- **Dado** seg., ter., qua., sex. e sáb. **então** "seg. a qua., sex. e sáb." (intervalo só com 3 ou mais dias seguidos; 2 dias seguidos continuam listados).
- **Dado** sex., sáb. e dom. **então** "sex. a dom.". Domingo e segunda não são tratados como seguidos (a semana da API começa na segunda).
- Todos os 7 dias continuam "Todos os dias".

**Erro da API de configuração**
- **Dado** que `/api/config/` falha por rede ou 5xx **quando** o app abre **então** ele continua tentando sozinho com intervalo crescente por cerca de 2 minutos, mostrando "Carregando" e a dica de servidor acordando.
- **Dado** que as tentativas se esgotam **então** a tela mostra um cabeçalho com ícone e "Guia de Promoções" (sem cidade, que vem da própria API), explica que o servidor não respondeu e pode estar iniciando, e oferece "Tentar de novo".
- **Dado** erro 4xx **então** não insiste (comportamento atual de não repetir erro de cliente).
- As demais consultas mantêm as 2 tentativas atuais.

**Cabeçalho**
- **Dado** 360 px de largura **então** ícone, nome do site e botão "Menu" ficam numa linha só, sem rolagem horizontal; no celular o nome fica em duas linhas compactas dentro do bloco da marca ("Guia de Promoções" e, menor, "Santarém"), com a mesma altura do botão.
- **Dado** desktop **então** ícone + "Guia de Promoções - Santarém" numa linha, como hoje.
- O ícone é decorativo (`aria-hidden`); o nome acessível do link continua o título do site.

**Prévia de link**
- `index.html` tem `og:title` "Guia de Promoções", `og:description` com a frase de quem conhece o projeto (guia de marca), `og:type`, `og:image` absoluto (1200×630, PNG) e `twitter:card` `summary_large_image`; a `description` passa a usar a mesma frase.
- A imagem nasce de um HTML com as cores e o ícone da marca (`docs/marca/og-image.html`), fotografado pelo Chrome sem interface com o comando documentado em `docs/marca.md` (sem dependência nova), e fica em `frontend/public/og-image.png`.
- A URL absoluta vem de uma variável de build nova `VITE_SITE_URL` (substituição nativa do Vite em `index.html`), definida no `render.yaml` e documentada no `.env.example`.

## Contrato

Sem mudança na API. Telas afetadas: cards de promoção, página do estabelecimento, cabeçalho de todas as páginas, tela de erro inicial, `index.html`. Textos novos em `messages.ts`.

## Critérios de aceite

- [x] Card de promoção sem espaço reservado de imagem; página do estabelecimento com faixa baixa.
- [x] Selo "-21%" com texto acessível quando há os dois preços e desconto ≥ 1%; ausente nos outros casos.
- [x] Tela de erro da configuração com cabeçalho e nome do produto, explicação e retentativa automática por ~2 min antes de aparecer.
- [x] Em 360 px, ícone, nome e "Menu" numa linha, sem rolagem horizontal.
- [x] `index.html` com `og:title`, `og:description`, `og:image` (1200×630) e a frase do guia de marca.
- [x] Ícone de etiqueta ao lado do nome no cabeçalho.
- [x] Dias seguidos (3+) como intervalo ("seg. a sex.").
- [x] **Não muda:** filtros, painel do lojista, formatação por `Intl`, 4xx sem retentativa, outras consultas com 2 tentativas, cobertura ≥ 70%.

## Entrega em dois PRs

1. **Cards e agenda:** espaço reservado, selo de desconto, intervalos de dias, faixa da página do estabelecimento.
2. **Marca e resiliência:** cabeçalho com ícone e linha única, tela de erro com retentativa longa, Open Graph; regravação da demo (`docs/demo/`) no fim, já que a interface muda.

## Fora do escopo

- Upload de fotos: é o item "Imagens de produto e de estabelecimento" do roadmap. O critério dele ("sem foto, continuam com o espaço reservado do mesmo tamanho") passa a contradizer este item; proponho reescrever para "sem foto, o card fica sem imagem e a página usa a faixa".
- `og:title` com o nome da cidade: o `index.html` é estático e a cidade só vem da API; exigiria renderização no servidor.
- Retentativa automática contínua na tela de erro depois das ~2 min: o botão cobre, e evita bater na API para sempre numa aba esquecida.

## Perguntas em aberto

1. **Card de estabelecimento** (lista `/estabelecimentos`): também tiro o espaço reservado, por coerência com o card de promoção, ou mantenho? Proposta: tirar.
2. **`VITE_SITE_URL`** como variável nova para o `og:image` absoluto (exigido pelas redes sociais). Ok?
3. **Duas linhas no nome no celular** (nome + cidade menor) em vez de cortar com reticências ou diminuir a fonte. Ok?
4. **Reescrever o critério do item de imagens** no roadmap, como em "Fora do escopo"?
