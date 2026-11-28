# Santarém (PA): dados de demonstração

> **Todos os estabelecimentos e promoções deste pacote são fictícios.** Os nomes foram inventados e não representam empresas reais. Telefones, redes sociais e números de endereço foram deixados em branco de propósito. Os bairros são reais, para que a demonstração se pareça com a cidade.

## Configuração da instância

No `backend/.env`:

```dotenv
SITE_NAME=Promoções de Santarém
REGION_NAME=Santarém
REGION_LOCALE=pt-BR
REGION_CURRENCY=BRL
REGION_TIME_ZONE=America/Santarem
REGION_DEMO_NOTICE=Demonstração com dados fictícios: estabelecimentos e promoções não são reais.
```

Santarém tem um identificador de fuso próprio no banco IANA (`America/Santarem`, UTC−3, sem horário de verão).

## Carga

```bash
python manage.py load_region regions/santarem
```

O pacote tem, de propósito, casos que exercitam os filtros da API: promoções só em certos dias da semana, uma com início futuro, algumas com data de fim e uma inativa.
