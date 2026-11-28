# 0002. Dados da cidade em pacotes de região

- **Status:** aceita
- **Data:** 2026-11-27

## Contexto

Uma instância nova precisa de bairros, categorias e, para demonstração, estabelecimentos e promoções. Cadastrar tudo à mão no admin não se repete com facilidade, e dados de demonstração com datas fixas envelhecem: em poucas semanas a demo fica cheia de promoções vencidas.

## Decisão

Os dados de uma cidade ficam num **pacote**, `backend/regions/<nome>/data.json`, carregado por `python manage.py load_region <pasta>`:

- **Tudo ou nada:** a carga roda numa transação; se um item é inválido, nada é gravado.
- **Mesmas regras do sistema:** cada objeto passa pelo `full_clean()` do modelo, que inclui as `CheckConstraint` e o `clean()`. A validação não é duplicada no carregador.
- **Idempotente:** o estabelecimento é identificado pelo usuário dono. Carregar de novo atualiza os dados e recria as promoções do pacote, sem duplicar e sem tocar em estabelecimentos reais.
- **Datas relativas** ao dia da carga (`starts_offset_days`, `ends_offset_days`).
- **Erros com o caminho exato** no JSON, por exemplo `establishments[3].promotions[0].weekdays`, e chaves desconhecidas são rejeitadas para pegar erros de digitação.
- As contas criadas ficam sem senha utilizável, a menos que `DEMO_MERCHANT_PASSWORD` esteja definida.

Um teste carrega **todos** os pacotes da pasta `regions/`, então um pacote inválido quebra o CI.

## Alternativas

- **Fixtures do Django (`loaddata`):** sem datas relativas, sem validação de modelo (gravam direto no banco) e com IDs fixos, frágeis para editar à mão.
- **YAML:** mais agradável de escrever, mas exige uma dependência a mais para pouco ganho.

## Consequências

- Os pacotes também servem de documentação viva do formato ([backend/regions/README.md](../../backend/regions/README.md)).
- As categorias são dados, e não código: em Santarém, "Açaí" (refeição) e "Sorvetes" (o açaí congelado) são categorias separadas, e outra região pode organizar de outro jeito.
