# Guia de Promoções

Template open source de guia de promoções locais: estabelecimentos publicam suas ofertas e o público encontra o que vale hoje, perto de casa. A cidade é configuração e dados, não código. Veja como [adaptar para a sua cidade](#adapte-para-a-sua-cidade).

[![Backend](https://github.com/pablosscosta/guia-promocoes/actions/workflows/backend.yml/badge.svg)](https://github.com/pablosscosta/guia-promocoes/actions/workflows/backend.yml)
[![Frontend](https://github.com/pablosscosta/guia-promocoes/actions/workflows/frontend.yml/badge.svg)](https://github.com/pablosscosta/guia-promocoes/actions/workflows/frontend.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-6-092E20?logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)

## Demonstração

**[guia-promocoes-web.onrender.com](https://guia-promocoes-web.onrender.com)**, com **dados fictícios** de Santarém (PA): os bairros são reais, mas os estabelecimentos e as promoções foram inventados.

![No celular, o visitante vê as promoções válidas hoje e busca "acai"; no desktop, o estabelecimento entra com a conta de demonstração e publica uma promoção; de volta ao celular, o visitante busca e encontra essa promoção, com o preço e o desconto](docs/assets/demo.gif)

- **Painel do estabelecimento:** use a conta de demonstração mostrada na tela de login. O que você criar some sozinho, porque a demo se reseta a cada reinício ([ADR 0008](docs/adr/0008-hospedagem-render.md)).
- **Primeiro acesso lento:** na hospedagem gratuita, depois de 15 minutos sem uso, a API leva até um minuto para acordar; o site avisa enquanto isso.
- **Na sua máquina:** siga [Como rodar localmente](#como-rodar-localmente). O vídeo é gravado por um script a partir do app de verdade ([docs/demo](docs/demo/)).

## Funcionalidades

**Público (sem conta)**
- Promoções válidas hoje, calculadas no fuso da região.
- Lista de promoções e de estabelecimentos com busca que ignora acentos ("acai" encontra "Açaí") e filtros por categoria e bairro, guardados na URL para compartilhar.
- Página de cada estabelecimento com contatos e promoções.
- Preços, datas e dias da semana no formato da região (`Intl`), mostrando o primeiro e o último dia em que a promoção realmente vale.

**Estabelecimento (painel)**
- Cadastro da conta junto com o estabelecimento, numa só transação.
- Criar, editar, ativar e desativar, e excluir promoções, com preço normal e promocional (campo com máscara de moeda), período de validade e dias da semana.
- Editar os dados do estabelecimento.

**Operador da instância**
- Admin do Django para bairros, categorias, usuários e moderação.
- `load_region`: carrega a cidade inteira (bairros, categorias, estabelecimentos e promoções) a partir de um pacote JSON.

## Tecnologias

| Camada | Tecnologia | Por quê |
|---|---|---|
| API | Django 6 + Django REST Framework | Admin pronto para o operador, ORM com constraints no banco e serializers para validar a entrada. |
| Autenticação | Simple JWT | API e site em domínios diferentes; refresh token rotacionado com blacklist ([ADR 0004](docs/adr/0004-autenticacao-jwt.md)). |
| Frontend | React 19 + TypeScript strict + Vite | Tipos estritos e o mesmo padrão dos meus outros projetos ([ADR 0006](docs/adr/0006-stack-do-frontend.md)). |
| Dados no frontend | TanStack Query | Cache, estados de carregamento e erro, e invalidação depois de editar. |
| Estilo | Tailwind CSS 4 | Tokens de cor num só lugar e visual consistente sem biblioteca de componentes. |
| Testes | pytest, Vitest, Testing Library, MSW | Testes pelo comportamento, com a API simulada no nível do HTTP. |
| Qualidade | Ruff, ESLint, Prettier, GitHub Actions | Lint, formatação e testes em todo PR, separados por backend e frontend. |

## Arquitetura

```mermaid
flowchart LR
    visitante([Visitante]) --> spa
    lojista([Estabelecimento]) --> spa
    operador([Operador]) --> admin

    subgraph frontend [Frontend: React]
        spa[Site e painel]
    end

    subgraph backend [Backend: Django]
        api[API REST<br/>/api/]
        admin[Admin<br/>/admin/]
        config[Configuração da região<br/>variáveis REGION_*]
    end

    pacote[(Pacote de região<br/>regions/cidade/data.json)] -- load_region --> db[(Banco de dados)]
    spa -- JSON + JWT --> api
    api --> db
    admin --> db
    config -. /api/config/ .-> spa
```

Cada deploy atende **uma região** ([ADR 0001](docs/adr/0001-uma-instancia-por-regiao.md)): nome, idioma, moeda e fuso vêm de variáveis de ambiente e chegam ao frontend por `/api/config/`, e os dados da cidade chegam por um pacote JSON ([ADR 0002](docs/adr/0002-pacote-de-regiao.md)). As regras de negócio ficam nos modelos (constraints e `clean()`), então valem igualmente para a API, o admin e a carga do pacote. Para usar em outra cidade, veja [Como adaptar para a sua cidade](docs/adaptar-para-sua-cidade.md).

## Como rodar localmente

**Pré-requisitos:** Python 3.12+, Node.js 24+ e npm.

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
```

Gere uma chave secreta e cole em `DJANGO_SECRET_KEY`, no `backend/.env`:

```bash
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```

Para ver a demonstração de Santarém, ajuste também no `.env` as variáveis de região indicadas em [backend/regions/santarem/README.md](backend/regions/santarem/README.md). Todas as variáveis estão comentadas no [`.env.example`](backend/.env.example).

```bash
python manage.py migrate
python manage.py load_region regions/santarem
python manage.py createsuperuser
python manage.py runserver
```

A API fica em http://127.0.0.1:8000/api/ e o admin em http://127.0.0.1:8000/admin/.

As contas de estabelecimento criadas pelo pacote não têm senha. Para entrar no painel com elas, rode a carga com `DEMO_MERCHANT_PASSWORD` definida:

```bash
DEMO_MERCHANT_PASSWORD='uma-senha-forte' python manage.py load_region regions/santarem
```

### Frontend

Em outro terminal:

```bash
cd frontend
npm ci
npm run dev
```

O site fica em http://localhost:5173. Ele usa a API em `http://127.0.0.1:8000/api` por padrão; para outro endereço, veja o [`frontend/.env.example`](frontend/.env.example).

## Adapte para a sua cidade

Cada instância atende uma região. O código não muda: a cidade vem de variáveis de ambiente e de um pacote de dados.

1. **Crie o pacote de dados.** Copie [`backend/regions/example/`](backend/regions/example/data.json) para `backend/regions/<sua-cidade>/` e preencha o `data.json` com bairros, categorias, estabelecimentos e promoções. O formato e as validações estão em [backend/regions/README.md](backend/regions/README.md). Para começar sem dados de exemplo, deixe `"establishments": []`: bastam bairros e categorias, e os estabelecimentos se cadastram depois pelo site.
2. **Configure a região** no `backend/.env`:

   | Variável | O que define | Exemplo |
   |---|---|---|
   | `REGION_NAME` | Nome da região no site e no título das páginas | `Santarém` |
   | `REGION_LOCALE` | Formato de números, preços e datas (tag BCP 47) | `pt-BR` |
   | `REGION_CURRENCY` | Moeda dos preços (código ISO 4217) | `BRL` |
   | `REGION_TIME_ZONE` | Fuso usado para saber o que vale "hoje" (banco IANA) | `America/Santarem` |
   | `REGION_DEMO_NOTICE` | Faixa de aviso no topo; vazio esconde | `Demonstração com dados fictícios…` |
   | `REGION_MAP_CENTER` | Ponto do mapa para estabelecimentos sem coordenadas; vazio esconde o mapa | `-2.4188,-54.7084` |
   | `SITE_NAME` | Nome do produto, antes da região | `Guia de Promoções` |

   Os textos da interface estão em português, centralizados em [`frontend/src/i18n/messages.ts`](frontend/src/i18n/messages.ts); `REGION_LOCALE` muda a formatação, não o idioma.
3. **Carregue a cidade:** `python manage.py load_region regions/<sua-cidade>`. A carga é tudo ou nada e pode rodar de novo sem duplicar.
4. **Rode ou publique:** siga [Como rodar localmente](#como-rodar-localmente) ou [Como publicar](#como-publicar), trocando `regions/santarem` pelo seu pacote.

O pacote de Santarém ([`backend/regions/santarem/`](backend/regions/santarem/)) é um exemplo completo, inclusive das categorias locais.

## Testes

```bash
cd backend && pytest --cov
```

```bash
cd frontend && npm run test:coverage
```

Os dois comandos medem a cobertura e falham abaixo de 70% (sem a medição: `pytest` e `npm test`).

- **Backend:** regras dos modelos e constraints do banco; permissões (anônimo, lojista, staff) e isolamento entre estabelecimentos; cadastro atômico, rotação e revogação de tokens e limite de tentativas; filtros, paginação (inclusive página fora do intervalo) e limite de queries por listagem; busca sem acentos; carga de pacotes, com um teste que valida **todos** os pacotes em `regions/`.
- **Frontend:** fluxos do usuário com a API simulada pelo MSW: filtros pela URL, login com retorno à página pedida, cadastro com erros nos campos, criação, edição e exclusão no painel, renovação de token compartilhada entre requisições, e formatação por região (inclusive em outra moeda e idioma).

No GitHub Actions, cada PR que altera o backend roda lint, formatação, checks do Django, migrações pendentes e testes com cobertura mínima de 70%; cada PR que altera o frontend roda formatação, lint, testes com cobertura mínima de 70% e build (com checagem de tipos). PRs só de documentação não disparam o CI.

## Como publicar

A demonstração roda no plano gratuito do [Render](https://render.com), descrita em [`render.yaml`](render.yaml) ([ADR 0008](docs/adr/0008-hospedagem-render.md)):

- **`guia-promocoes-web`:** o frontend como site estático.
- **`guia-promocoes-api`:** o Django com `gunicorn`. O banco é SQLite no disco temporário do serviço: a cada início, o serviço migra o banco e carrega o pacote de região, então a demo se reseta sozinha a cada deploy ou depois de 15 minutos sem acesso.

Para publicar a sua cidade:

1. Faça um fork e, no Render, crie um **Blueprint** apontando para o repositório.
2. No `render.yaml`, ajuste as variáveis `REGION_*`, o pacote em `load_region` e os endereços (`DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`, `CORS_ALLOWED_ORIGINS` e `VITE_API_URL`) para os nomes dos seus serviços.
3. Para uma instância com dados reais, troque o SQLite temporário por um PostgreSQL e remova `DEMO_LOGIN_USERNAME`, que exibe a conta de demonstração na tela de login.

No plano gratuito, a API dorme depois de 15 minutos sem acesso e leva cerca de um minuto para acordar; o site avisa quando isso acontece.

## Decisões e aprendizados

- **A cidade é configuração e dados, não código.** Separar o que muda por região (variáveis e pacote) do produto permitiu montar a demonstração de Santarém sem uma linha específica da cidade no código. Até as categorias são locais: em Santarém, açaí batido é refeição, e o congelado é sorvete ([ADR 0001](docs/adr/0001-uma-instancia-por-regiao.md), [ADR 0002](docs/adr/0002-pacote-de-regiao.md)).
- **Regras no banco e no modelo, não só na API.** `CheckConstraint` e `clean()` garantem preço promocional menor que o normal e período com pelo menos um dia válido em qualquer caminho de escrita. A refatoração começou fechando falhas reais: anônimos apagavam categorias e um lojista criava promoções no estabelecimento de outro. Cada uma virou teste de regressão.
- **Mostrar a data em que a promoção realmente vale.** Uma promoção de fim de semana "até quarta, 27/01" na prática termina no domingo, dia 24; o card mostra "Até dom., 24/01/2027".
- **Sessão JWT com renovação única.** Como o refresh token é rotacionado, duas renovações simultâneas se anulariam; o cliente compartilha uma só ([ADR 0004](docs/adr/0004-autenticacao-jwt.md)).
- **Busca sem acentos portável.** Um texto normalizado por registro funciona igual no SQLite e no PostgreSQL, ao contrário da extensão `unaccent` ([ADR 0005](docs/adr/0005-busca-sem-acentos.md)).
- **Demonstração de custo zero que se reseta sozinha.** No Render gratuito, o disco é apagado a cada reinício; em vez de lutar contra isso, a API recria o banco a partir do pacote de região ao iniciar, e ninguém deixa conteúdo permanente na demo ([ADR 0008](docs/adr/0008-hospedagem-render.md)).

## Próximos passos

O que ficou fora do MVP está no [roadmap](docs/ROADMAP.md). Os principais itens: upload de fotos de produto e de estabelecimento, mapa real com localização marcada pelo lojista e categoria por promoção.

## Licença

[MIT](LICENSE).

## Autor

**Pablo Costa**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-pablosilva013-0A66C2)](https://www.linkedin.com/in/pablosilva013)
[![GitHub](https://img.shields.io/badge/GitHub-pablosscosta-181717?logo=github&logoColor=white)](https://github.com/pablosscosta)
[![Portfólio](https://img.shields.io/badge/Portf%C3%B3lio-acessar-0F766E?logo=netlify&logoColor=white)](https://portfolio-pablosscosta.netlify.app/)
