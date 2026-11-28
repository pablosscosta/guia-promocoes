# Santarém (PA): dados de demonstração

> **Todos os estabelecimentos e promoções deste pacote são fictícios.** Os nomes foram inventados e não representam empresas reais. Telefones, redes sociais e números de endereço foram deixados em branco de propósito. Os bairros são reais, para que a demonstração se pareça com a cidade.

## Configuração da instância

No `backend/.env`:

```dotenv
REGION_NAME=Santarém
REGION_LOCALE=pt-BR
REGION_CURRENCY=BRL
REGION_TIME_ZONE=America/Santarem
REGION_DEMO_NOTICE=Demonstração com dados fictícios: estabelecimentos e promoções não são reais.
REGION_MAP_CENTER=-2.4188,-54.7084
```

Como os estabelecimentos são fictícios, o pacote não tem coordenadas: a página de cada um mostra o mapa na Praça Barão de Santarém (Praça São Sebastião), uma praça pública no centro, perto da orla, com um aviso de que a localização é ilustrativa. As coordenadas vêm do OpenStreetMap.

O site aparece como "Guia de Promoções - Santarém": o nome do produto (`SITE_NAME`, padrão "Guia de Promoções") seguido da região.

Santarém tem um identificador de fuso próprio no banco IANA (`America/Santarem`, UTC−3, sem horário de verão).

## Carga

```bash
python manage.py load_region regions/santarem
```

As categorias seguem o costume local: **Açaí** é o açaí batido, servido em tigela ou com peixe, como refeição; o açaí congelado, de sorvete ou picolé, fica em **Sorvetes**. Outra região pode organizar as categorias de outro jeito sem mudar código, só o pacote.

O pacote tem, de propósito, casos que exercitam os filtros da API: promoções só em certos dias da semana, uma com início futuro, algumas com data de fim e uma inativa.
