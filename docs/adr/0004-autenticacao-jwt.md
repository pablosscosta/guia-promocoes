# 0004. Autenticação JWT com refresh rotacionado

- **Status:** aceita
- **Data:** 2026-11-27

## Contexto

O frontend e a API ficam em domínios diferentes (por exemplo, o site no Netlify e a API em outro host). A sessão precisa sobreviver a um recarregamento da página sem obrigar o lojista a entrar de novo a toda hora.

## Decisão

- **Simple JWT** com access token curto (15 minutos) e refresh token de 7 dias, **rotacionado a cada uso**; o anterior vai para a blacklist. O logout também revoga o refresh token no servidor.
- No navegador, o **access token fica só em memória** e o **refresh token no `localStorage`**.
- O cliente HTTP renova o access token automaticamente ao receber 401, e requisições paralelas **compartilham uma única renovação**. Como o refresh é rotacionado, duas renovações simultâneas invalidariam uma à outra.
- Requisições a endpoints públicos não enviam credenciais, então um token expirado não quebra páginas públicas.
- O cadastro cria a conta e o estabelecimento numa transação e já devolve os tokens. Login e cadastro têm limite de 10 tentativas por minuto.

## Alternativas

- **Cookie `httpOnly` com sessão do Django:** imune a leitura por scripts, mas com front e API em domínios diferentes exige cookies `SameSite=None`, proteção CSRF entre domínios e CORS com credenciais. É mais configuração e mais pontos de falha para este projeto.
- **Os dois tokens em memória:** a sessão se perderia a cada recarregamento.

## Consequências

- **Risco aceito:** um XSS no site poderia ler o refresh token do `localStorage`. As mitigações são a rotação com blacklist, a vida curta do access token, o React escapar o conteúdo por padrão e a ausência de HTML vindo do usuário.
- Se a API e o site passarem a compartilhar o mesmo domínio, migrar o refresh token para um cookie `httpOnly` deve ser reavaliado.
