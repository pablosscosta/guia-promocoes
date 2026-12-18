# Guia de Promoções

Template open source de guia de promoções locais. Cada deploy atende **uma região**: a cidade é configuração (variáveis `REGION_*`) e dados (pacote em `backend/regions/<nome>/`), nunca código. A demonstração usa dados fictícios de Santarém (PA).

## Stack

- **Backend** (`backend/`): Python 3.12, Django 6, Django REST Framework, Simple JWT. SQLite em desenvolvimento.
- **Frontend** (`frontend/`): React 19, TypeScript strict, Vite, React Router, TanStack Query, Tailwind CSS 4.
- **Testes**: pytest + pytest-django no backend; Vitest + Testing Library + MSW no frontend.
- **Qualidade**: Ruff no backend; ESLint (com tipos) + Prettier no frontend. CI no GitHub Actions para cada lado, com cobertura mínima de 70%.
- **Hospedagem**: demonstração no Render gratuito (`render.yaml`): site estático + API com SQLite temporário que se reseta a cada início (ADR 0008).

## Comandos

Backend (em `backend/`, com o venv `.venv` ativo):

```bash
ruff check . && ruff format --check .
python manage.py check && python manage.py makemigrations --check --dry-run
pytest --cov
python manage.py load_region regions/santarem
```

Frontend (em `frontend/`):

```bash
npm run format:check && npm run lint && npm run test:coverage && npm run build
```

## Organização

- `backend/accounts`: usuário (dono de estabelecimento) e autenticação JWT.
- `backend/catalog`: bairros, categorias, estabelecimentos e promoções; API pública e painel do estabelecimento (`merchant_*`).
- `backend/region`: configuração da região, system checks e o comando `load_region`.
- `backend/regions/`: pacotes de dados por cidade.
- `frontend/src/api`: cliente HTTP, tipos da API e hooks do TanStack Query.
- `frontend/src/i18n/messages.ts`: todos os textos da interface.
- `docs/adr/`: decisões de arquitetura.
- `docs/marca.md`: posicionamento, tom de voz, paleta e ícone (ADR 0009).
- `docs/ROADMAP.md`: o que foi entregue e os próximos passos, com critérios de aceite.

## Convenções do projeto

- Nada específico de uma cidade no código: nome, moeda, idioma e fuso vêm de `/api/config/`; formatação com `Intl`.
- Regras de negócio no modelo (constraints e `clean()`), para valer igual na API, no admin e nos pacotes de região.
- Textos de interface em pt-BR e centralizados em `messages.ts`; código e nomes em inglês.
- Testes de frontend pelo comportamento do usuário, com a API simulada pelo MSW (requisição sem handler falha o teste).
- Toda decisão de arquitetura relevante ganha uma ADR em `docs/adr/`.
