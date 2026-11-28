# Como adaptar para a sua cidade

O Guia de Promoções foi feito para servir a qualquer cidade sem mudar código: cada instância atende **uma região** ([ADR 0001](adr/0001-uma-instancia-por-regiao.md)), definida por **configuração** e por um **pacote de dados** ([ADR 0002](adr/0002-pacote-de-regiao.md)). A demonstração de Santarém (PA) foi montada exatamente com os passos abaixo.

## 1. Configure a região

No `backend/.env` (copiado de `backend/.env.example`):

```dotenv
REGION_NAME=Florianópolis
REGION_LOCALE=pt-BR
REGION_CURRENCY=BRL
REGION_TIME_ZONE=America/Sao_Paulo
```

| Variável | O que define | Formato |
|---|---|---|
| `SITE_NAME` | Nome do produto, exibido como "Guia de Promoções - Florianópolis" | Texto (padrão: Guia de Promoções) |
| `REGION_NAME` | Nome da cidade ou região | Texto |
| `REGION_LOCALE` | Idioma e formatação de números e datas | Tag BCP 47, como `pt-BR` ou `es-AR` |
| `REGION_CURRENCY` | Moeda dos preços | Código ISO 4217, como `BRL` ou `ARS` |
| `REGION_TIME_ZONE` | Fuso usado para "válidas hoje" | Nome IANA, como `America/Manaus` |
| `REGION_DEMO_NOTICE` | Faixa de aviso no topo do site (opcional) | Texto; vazio esconde a faixa |

Valores inválidos impedem o Django de iniciar, com uma mensagem dizendo qual variável corrigir:

```bash
python manage.py check
```

## 2. Crie o pacote de dados

Copie o modelo e edite:

```bash
cp -r backend/regions/example backend/regions/florianopolis
```

O `data.json` tem três listas: `neighborhoods` (bairros), `categories` (categorias) e `establishments` (estabelecimentos e suas promoções). O formato completo está em [backend/regions/README.md](../backend/regions/README.md).

Dicas:

- **Categorias são locais.** Organize como as pessoas da cidade procuram. Em Santarém, açaí batido é refeição ("Açaí") e o congelado fica com os sorvetes ("Sorvetes"); em outra região pode ser diferente.
- **Use datas relativas** (`starts_offset_days`, `ends_offset_days`) para a demonstração não envelhecer.
- **Para uma demonstração**, invente nomes de estabelecimentos e deixe telefones, redes sociais e números de endereço em branco, para não coincidir com pessoas ou empresas reais. Ligue também o `REGION_DEMO_NOTICE`.

## 3. Carregue o pacote

```bash
cd backend
python manage.py load_region regions/florianopolis
```

- Se algo estiver errado, nada é gravado, e a mensagem aponta o item, por exemplo `establishments[2].neighborhood: 'Centro Histórico' não foi declarado no pacote.`
- Pode rodar de novo depois de editar: os dados são atualizados sem duplicar.
- Para uma demonstração em que visitantes possam entrar no painel, defina `DEMO_MERCHANT_PASSWORD` antes da carga.

## 4. Confira

- `python manage.py runserver` e `npm run dev` (veja o [README](../README.md#como-rodar-localmente)).
- Acesse http://localhost:5173: o nome, os preços e os dias da semana já aparecem no formato da região.
- Rode os testes do backend: um deles carrega **todos** os pacotes da pasta `regions/`, garantindo que o seu também é válido.

```bash
pytest region/tests/test_loader.py
```
