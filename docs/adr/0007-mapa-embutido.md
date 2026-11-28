# 0007. Mapa embutido do OpenStreetMap, sem biblioteca

- **Status:** aceita
- **Data:** 2026-11-28

## Contexto

A página do estabelecimento deve mostrar onde ele fica. Os estabelecimentos da demonstração são fictícios e não têm coordenadas: um pino inventado numa rua real poderia apontar a casa de alguém ou um comércio de verdade. O painel do lojista ainda não tem um campo para marcar a localização.

## Decisão

- **Mapa embutido do OpenStreetMap** (`iframe` de `openstreetmap.org/export/embed.html`) com o pino e o link "Ver mapa maior". Carrega só quando aparece na tela (`loading="lazy"`), e a atribuição ao OpenStreetMap vem no próprio mapa.
- **Ponto do mapa:** as coordenadas do estabelecimento, quando existem; senão, o centro da região, configurado em `REGION_MAP_CENTER` e exposto em `/api/config/`, com o aviso "Localização ilustrativa: o mapa mostra o centro de {região}, não o endereço do estabelecimento". Sem nenhum dos dois, o mapa não aparece.
- Na demonstração de Santarém, o ponto é a Praça Barão de Santarém (Praça São Sebastião), uma praça pública no centro, perto da orla, com coordenadas tiradas do OpenStreetMap. O ponto deve ser sempre um lugar público, nunca um endereço que possa ser uma casa ou um comércio.

## Alternativas

- **Biblioteca de mapas (Leaflet, MapLibre GL):** interativa e mais detalhada, mas é uma dependência e uma camada de código a mais para um único pino que, na demo, é ilustrativo. Fica para quando houver localização real ([ROADMAP](../../ROADMAP.md)).
- **Imagem estática do mapa:** exigiria um serviço de mapas estáticos, geralmente com chave de API.
- **Sem mapa até ter coordenadas reais:** a página perderia a referência de localização na demonstração.

## Consequências

- Sem dependência nova e com pouco código.
- O navegador do visitante carrega conteúdo do OpenStreetMap ao abrir a página do estabelecimento, sujeito à política de uso dos mapas do projeto, adequada para o volume de uma demonstração.
- O mapa é pouco personalizável (estilo, vários pinos, interação). Isso motiva a troca por uma tecnologia de mapa mais detalhada quando a localização real entrar.
