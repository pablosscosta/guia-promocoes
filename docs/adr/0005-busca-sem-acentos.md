# 0005. Busca sem acentos com texto normalizado

- **Status:** aceita
- **Data:** 2026-11-28

## Contexto

Em português é comum buscar sem acento, ainda mais no celular: "tucunare", "acai", "mare mansa". O `icontains` do Django compara letra a letra, e essas buscas não encontravam nada. O desenvolvimento usa SQLite, e a produção deve usar PostgreSQL.

## Decisão

Estabelecimentos e promoções guardam uma coluna `search_text` com o texto já **normalizado**: sem acentos (decomposição Unicode NFKD), em minúsculas e com espaços simples. O termo buscado passa pela mesma normalização (`catalog/search.py`), e cada palavra precisa aparecer no texto, em qualquer ordem.

- O texto de uma promoção inclui o nome do estabelecimento; renomear o estabelecimento atualiza as promoções dele.
- Saves parciais (`update_fields`) também gravam o texto recalculado.
- A migração preenche os registros que já existiam, com uma cópia própria da normalização: migrações não devem depender de código que pode mudar.

## Alternativas

- **Extensão `unaccent` do PostgreSQL:** dispensaria a coluna extra, mas não existe no SQLite, e o comportamento ficaria diferente entre desenvolvimento e produção.
- **Busca textual completa do PostgreSQL:** mais poderosa (radicais, relevância), mas pelo mesmo motivo do SQLite e desnecessária para o volume de uma cidade.

## Consequências

- O comportamento é igual nos dois bancos e fácil de testar.
- A busca por "contém" não usa índice. Para o volume de uma cidade isso não importa; com muito volume, PostgreSQL com índice trigrama seria o próximo passo.
