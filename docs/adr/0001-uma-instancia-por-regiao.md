# 0001. Uma instância por região

- **Status:** aceita
- **Data:** 2026-11-27

## Contexto

O projeto deve servir a qualquer cidade, começando por uma demonstração em Santarém (PA). Era preciso decidir se um mesmo deploy atende várias cidades ou só uma.

## Decisão

Cada deploy atende **uma região**. O que muda de uma cidade para outra é configuração, lida do ambiente e validada por *system checks* do Django na inicialização:

| Variável | Exemplo |
|---|---|
| `SITE_NAME` | Guia de Promoções |
| `REGION_NAME` | Santarém |
| `REGION_LOCALE` | pt-BR |
| `REGION_CURRENCY` | BRL |
| `REGION_TIME_ZONE` | America/Santarem |
| `REGION_DEMO_NOTICE` | Demonstração com dados fictícios… |

O backend expõe esses valores em `GET /api/config/`, e o frontend formata moeda, datas e dias da semana com `Intl` a partir deles. "Válidas hoje" é calculado no fuso da região, não no do servidor nem no do navegador.

## Alternativas

- **Várias cidades num mesmo deploy (multi-tenant):** toda tabela e toda consulta teriam de filtrar pela cidade, com risco de vazar dados entre cidades, além de moeda e fuso diferentes na mesma tela. É complexidade sem necessidade real hoje.

## Consequências

- Adaptar para outra cidade é configurar o ambiente e carregar um pacote de dados ([ADR 0002](0002-pacote-de-regiao.md)), sem mudar código.
- Atender duas cidades exige dois deploys. Se um dia isso for um problema, a mudança para multi-tenant merece uma nova ADR.
