# Roadmap

O que já foi entregue e o que ficou fora do MVP, em ordem aproximada de prioridade. Cada item tem os critérios de aceite que dizem quando ele está pronto.

## Entregue

- [x] **Fundação do backend**: Django + DRF, Ruff, pytest e CI.
- [x] **Domínio e API**: bairros, categorias, estabelecimentos e promoções, com permissões por dono e regras no modelo.
- [x] **Pacotes de região**: comando `load_region` e demonstração com dados fictícios de Santarém.
- [x] **Frontend**: React + TypeScript, busca e filtros públicos e painel do estabelecimento.
- [x] **Filtros por dia e data e navegação no celular.**
- [x] **Espaço para fotos e mapa embutido** na página do estabelecimento ([ADR 0007](adr/0007-mapa-embutido.md)).
- [x] **Demonstração no ar** no Render gratuito, com banco que se reseta sozinho ([ADR 0008](adr/0008-hospedagem-render.md)).

## Próximo

- [ ] **Apresentação do produto** (avaliação de design de 18/12/2026; seguir o [guia de marca](marca.md))
  - Sem foto, os cards de promoção não mostram o espaço reservado "Imagem do produto"; a página do estabelecimento usa uma faixa baixa no lugar.
  - O card mostra o desconto ("-21%") quando há preço normal e promocional.
  - Se a API não responde, a tela de erro mantém o cabeçalho com o nome do produto, explica o que houve e tenta de novo sozinha por mais tempo.
  - No celular (360 px), o nome do site e o botão "Menu" cabem numa linha.
  - O `index.html` tem `og:title`, `og:description` e `og:image` (1200×630) com a frase do guia de marca.
  - O ícone de etiqueta aparece ao lado do nome no cabeçalho.
  - Dias seguidos aparecem como intervalo ("seg. a sex.").
- [ ] **Imagens de produto e de estabelecimento**
  - O lojista envia a foto pelo painel; a API aceita só JPEG, PNG ou WebP até um tamanho máximo e redimensiona antes de guardar.
  - Arquivo inválido mostra mensagem clara no formulário, sem perder o que já foi preenchido.
  - As imagens ficam num armazenamento de objetos, porque hosts gratuitos apagam arquivos locais a cada deploy; a escolha vira ADR.
  - Sem foto, o card fica sem imagem e a página do estabelecimento usa a faixa baixa da marca ([spec 0001](specs/0001-apresentacao-do-produto.md)).

## Depois

- [ ] **Categoria por promoção**
  - Cada promoção tem a própria categoria; a do estabelecimento vira só o padrão ao criar.
  - Numa hamburgueria que também é pizzaria, uma promoção de hambúrguer não aparece no filtro "Pizzarias".
  - Os pacotes de região e o `load_region` aceitam a categoria por promoção.
- [ ] **Mapa real dos estabelecimentos**
  - O lojista marca a localização num campo "marcar no mapa" do painel.
  - Um mapa interativo (por exemplo, MapLibre GL ou Leaflet, decisão registrada em ADR) mostra vários estabelecimentos ao mesmo tempo.
  - Na demonstração com dados fictícios, os pinos continuam sem apontar casas ou comércios reais.
- [ ] **Promoções em cards ou em lista compacta**
  - O visitante alterna entre cards e lista, e a escolha é lembrada no aparelho.
  - A lista compacta mostra mais promoções por tela no celular, sem rolagem horizontal em 360 px.
- [ ] **Moderação de cadastros**
  - Um estabelecimento novo só aparece no site público depois de aprovado pelo operador no admin.
  - O lojista vê no painel que o cadastro está em análise.
- [ ] **Recuperação de senha por e-mail**
  - O lojista recebe um link de uso único e com prazo de validade para definir uma senha nova.
  - A resposta não revela se o e-mail está cadastrado, e o pedido tem limite de tentativas.

## Ideias

- [ ] Conta de cliente com favoritos e alertas de promoções.
- [ ] Tradução da interface; os textos já estão centralizados em `frontend/src/i18n/messages.ts`.
