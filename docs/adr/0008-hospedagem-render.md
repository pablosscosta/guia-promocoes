# 0008. Demonstração no Render gratuito, com banco que se reseta sozinho

- **Status:** aceita
- **Data:** 2026-11-30

## Contexto

A demonstração de Santarém precisa ficar no ar para o portfólio. Os requisitos:

1. **Custo zero**, sem cartão cadastrado, para que nada vire pago por acidente.
2. **O banco pode ser resetado**: a demo existe para ser usada, não para guardar dados.
3. **Pouca manutenção**: nada que exija ação manual todo mês.
4. **Caminho aberto para PostgreSQL**, que o RAG com `pgvector` vai exigir depois.

O portfólio fica no Netlify, cujo plano gratuito tem créditos compartilhados por todos os sites da conta: se acabarem, o portfólio sai do ar junto.

## Decisão

Tudo no **Render**, no plano gratuito, descrito em `render.yaml` (Blueprint):

- **`guia-promocoes-web`**: o frontend como site estático. Não dorme e não consome créditos do Netlify.
- **`guia-promocoes-api`**: o Django com `gunicorn`, servindo os arquivos estáticos do admin com `whitenoise`.
- **Banco: SQLite no disco temporário do serviço.** No plano gratuito, o disco é apagado a cada deploy, reinício ou quando o serviço dorme (após 15 minutos sem acesso). Ao iniciar, o serviço roda `migrate`, `createcachetable` e `load_region regions/santarem`, então a demo sempre nasce limpa e se reseta sozinha.
- **Limite de tentativas de login** num cache em tabela do banco, compartilhado pelos processos do `gunicorn`.
- **Conta de demonstração pública** na tela de login (`DEMO_LOGIN_USERNAME` + `DEMO_MERCHANT_PASSWORD`), para o visitante conhecer o painel. Só aparece quando a variável do usuário é definida explicitamente.
- Cada serviço só é reconstruído quando muda a própria pasta (`buildFilter`).

## Alternativas

- **Frontend no Netlify:** funcionaria, mas consome os créditos compartilhados com o portfólio.
- **PostgreSQL gratuito do Render:** expira 30 dias após a criação e é apagado depois do prazo de carência. Exigiria recriar o banco todo mês.
- **Neon (PostgreSQL gratuito, sem expiração):** atende, mas é uma conta e um serviço a mais para dados que podem ser descartados. Fica para quando o PostgreSQL for necessário.
- **Fly.io:** sólido, mas exige cartão e cobra o mês inteiro se o uso passar da franquia.
- **Só um vídeo da demonstração:** não permite ao visitante interagir nem mostra a aplicação em produção.

## Consequências

- **Primeiro acesso lento:** depois de 15 minutos parada, a API leva cerca de um minuto para acordar, mais alguns segundos para carregar o pacote. O site mostra "Acordando o servidor…" quando a resposta demora.
- **O que o visitante cria no painel some** no próximo reset. Para uma demonstração, isso é uma vantagem: ninguém deixa conteúdo permanente.
- **SQLite em produção** é aceitável só porque os dados são descartáveis. Para dados reais, ou para o RAG, o próximo passo é PostgreSQL (Neon, por exemplo) via `DATABASE_URL`, sem mudar o restante da arquitetura.
- O plano gratuito do Render não é indicado para produção pelo próprio provedor; serve para demonstração.
