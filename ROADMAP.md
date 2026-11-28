# Roadmap

O que ficou fora do MVP, em ordem aproximada de prioridade.

## Próximo

- [ ] **Deploy da demonstração de Santarém**: frontend no Netlify, API e PostgreSQL num host com plano gratuito (a escolher, conferindo os preços atuais).
- [ ] **Imagens de produto e de estabelecimento**: upload validado (tipo, tamanho, redimensionamento) e armazenamento de objetos, porque hosts gratuitos apagam arquivos locais a cada deploy. Até lá, cards e página do estabelecimento mostram um espaço reservado ("Imagem do produto", "Imagem do estabelecimento") do mesmo tamanho da foto.

## Depois

- [ ] **Categoria por promoção**: hoje a categoria é do estabelecimento, então numa hamburgueria que também é pizzaria uma promoção de hambúrguer aparece no filtro "Pizzarias".
- [ ] **Mapa real dos estabelecimentos**: hoje a página do estabelecimento embute um mapa simples do OpenStreetMap, no centro da região quando não há coordenadas ([ADR 0007](docs/adr/0007-mapa-embutido.md)). O próximo passo é a localização de verdade: um campo "marcar no mapa" no painel do lojista e uma tecnologia de mapa mais detalhada e interativa (por exemplo, MapLibre GL com mapas vetoriais, ou Leaflet), que permita também ver vários estabelecimentos no mesmo mapa. Na demonstração com dados fictícios, os pinos continuam sem apontar casas ou comércios reais.
- [ ] **Ver promoções em cards ou em lista compacta**: mais itens por tela no celular. Reavaliar com o uso real, agora que os cards têm espaço de imagem.
- [ ] **Moderação de cadastros**: hoje um estabelecimento novo aparece logo; o operador pode precisar aprovar antes.
- [ ] **Recuperação de senha por e-mail.**

## Ideias

- [ ] Conta de cliente com favoritos e alertas de promoções.
- [ ] Tradução da interface; os textos já estão centralizados em `frontend/src/i18n/messages.ts`.
