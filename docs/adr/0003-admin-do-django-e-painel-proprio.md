# 0003. Admin do Django para o operador, painel próprio para o estabelecimento

- **Status:** aceita
- **Data:** 2026-11-27

## Contexto

Há dois tipos de gestão: o **operador** da instância, que cuida de bairros, categorias, usuários e moderação, e o **estabelecimento**, que cuida só dos próprios dados e promoções. O público navega sem conta.

## Decisão

- **Operador:** usa o admin do Django (`/admin/`), configurado com listagens, filtros, busca e promoções editáveis dentro do estabelecimento.
- **Estabelecimento:** usa um painel na aplicação (`/painel`), apoiado em endpoints `/api/merchant/` cujo queryset é sempre limitado ao estabelecimento do usuário. Promoções de outro estabelecimento respondem 404, e o estabelecimento de uma promoção nova vem do usuário, nunca do payload.
- Só existem contas de estabelecimento (um por conta) e contas de staff. Categorias e bairros não podem ser escritos pela API.

## Alternativas

- **Painel de administração próprio:** reconstruiria autenticação, permissões, busca e histórico de alterações que o admin do Django já entrega testados, para um público de uma ou poucas pessoas técnicas.
- **Conta de cliente:** não tinha função no MVP. Pode voltar se surgirem favoritos ou alertas.

## Consequências

- O esforço de interface vai para o que é produto: o painel do lojista.
- Se o operador de uma instância não for técnico, um painel de operação amigável pode virar uma funcionalidade futura.
