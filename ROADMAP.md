# Roadmap

O que ficou fora do MVP, em ordem aproximada de prioridade.

## Próximo

- [ ] **Deploy da demonstração de Santarém**: frontend no Netlify, API e PostgreSQL num host com plano gratuito (a escolher, conferindo os preços atuais).
- [ ] **Imagens de produto e de estabelecimento**: upload validado (tipo, tamanho, redimensionamento) e armazenamento de objetos, porque hosts gratuitos apagam arquivos locais a cada deploy. Até lá, os cards seguem sem imagem.

## Depois

- [ ] **Categoria por promoção**: hoje a categoria é do estabelecimento, então numa hamburgueria que também é pizzaria uma promoção de hambúrguer aparece no filtro "Pizzarias".
- [ ] **Mapa opcional**, usando as coordenadas que o modelo já aceita.
- [ ] **Moderação de cadastros**: hoje um estabelecimento novo aparece logo; o operador pode precisar aprovar antes.
- [ ] **Recuperação de senha por e-mail.**

## Ideias

- [ ] Conta de cliente com favoritos e alertas de promoções.
- [ ] Tradução da interface; os textos já estão centralizados em `frontend/src/i18n/messages.ts`.
