# Vídeo de demonstração

Grava o app de verdade (API Django + frontend React) com o pacote fictício de Santarém, conduzido pelo Playwright em duas telas ao mesmo tempo.

## O que a gravação mostra

- **Celular, visitante** (390×720): começa na home, com as promoções válidas hoje (o valor principal do produto, segundo o [guia de marca](../marca.md)), abre a lista e busca "acai", sem acento; as promoções de açaí aparecem, com preço e selo de desconto.
- **Desktop, estabelecimento** (1100×700): entra com a conta de demonstração e cria a "Peixada da orla", com a máscara de moeda preenchendo os preços.
- **Celular** de novo: busca "peixada" e encontra a promoção que acabou de ser publicada.

## Como as duas telas ficam distintas

As gravações são montadas num palco (`stage.mjs`): fundo escuro que contrasta com o app claro, uma janela de navegador em volta do desktop, um aparelho em volta do celular e um rótulo acima de cada tela, dizendo o aparelho e quem está usando. O layout fica só nesse arquivo: dele saem a moldura (um SVG com "buracos" transparentes onde as telas aparecem) e as posições que o `ffmpeg` usa para encaixar cada gravação.

## Como funciona

- O script copia o `backend/` para uma pasta temporária, com SQLite próprio, roda as migrações e carrega `regions/santarem`. O banco de desenvolvimento não é tocado.
- A API sobe na porta 8010 e o Vite na 5180, para não conflitar com servidores que você já tenha rodando.
- A senha da conta de demonstração só existe nessa cópia temporária, apagada no fim.

## Regravar

Requisitos: Node 24, o venv do backend em `backend/.venv` com as dependências instaladas, as dependências do `frontend/` instaladas e o `ffmpeg` no PATH.

```bash
cd docs/demo
npm install
npx playwright install chromium   # só na primeira vez
npm run record
```

Saída em `docs/assets/`:

| Arquivo | Uso |
| --- | --- |
| `demo.mp4`, `demo.jpg` | o palco com as duas telas (1706×916), para embutir em sites |
| `demo-desktop.mp4`, `demo-desktop.jpg` | vídeo e poster só do desktop |
| `demo-celular.mp4`, `demo-celular.jpg` | vídeo e poster só do celular |
| `demo.gif` | o palco em tamanho menor e com menos cores (até ~1,5 MB), para o README |

O Playwright fica só aqui, com `package.json` próprio: não entra nas dependências do app nem no CI.
