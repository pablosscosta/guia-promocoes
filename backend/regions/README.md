# Pacotes de região

Um pacote de região reúne os dados de uma cidade: bairros, categorias, estabelecimentos e promoções. Para adaptar o guia a outra cidade, crie uma pasta aqui com um `data.json` e ajuste as variáveis de região no `.env` (veja `backend/.env.example`).

| Pacote | Para que serve |
|---|---|
| [`example/`](example/data.json) | Modelo mínimo do formato. Use como ponto de partida. |
| [`santarem/`](santarem/) | Demonstração com dados **fictícios** de Santarém (PA). |

## Como carregar

```bash
python manage.py load_region regions/santarem
```

- **Tudo ou nada:** se qualquer item for inválido, nada é gravado e a mensagem aponta o caminho do erro, por exemplo `establishments[3].promotions[0].weekdays`.
- **Pode rodar de novo:** os estabelecimentos são identificados pelo `username` do dono. Uma nova carga atualiza os dados e recria as promoções do pacote, sem duplicar. Estabelecimentos cadastrados por usuários reais não são alterados.
- **Senha das contas:** por padrão, as contas criadas pelo pacote não conseguem entrar no painel. Para uma demonstração com login, defina `DEMO_MERCHANT_PASSWORD` antes de carregar (a senha passa pelos mesmos validadores do cadastro).

## Formato do `data.json`

```jsonc
{
  "neighborhoods": ["Centro", "Bairro Norte"],          // nomes únicos
  "categories": ["Bares", "Restaurantes"],              // nomes únicos
  "establishments": [
    {
      "owner": { "username": "demo-bar", "email": "bar@demo.example.com" },
      "name": "Bar Exemplo",
      "address": "Rua Exemplo, s/n",
      "neighborhood": "Centro",                         // precisa estar em "neighborhoods"
      "categories": ["Bares"],                          // ao menos uma, declarada em "categories"
      "description": "",                                // opcionais: description, phone,
      "latitude": null, "longitude": null,              // whatsapp, instagram, latitude, longitude
      "promotions": [
        {
          "title": "Happy hour",
          "description": "",
          "regular_price": "16.00",                     // preços como texto, para não perder precisão
          "promo_price": "12.00",                       // precisa ser menor que regular_price
          "weekdays": [3, 4],                           // 0 = segunda ... 6 = domingo (padrão: todos)
          "starts_offset_days": -7,                     // dias a partir da data da carga (padrão: 0)
          "ends_offset_days": 30,                       // omita para não ter data de fim
          "is_active": true
        }
      ]
    }
  ]
}
```

As datas são **relativas ao dia da carga** para que uma demonstração não fique cheia de promoções vencidas com o tempo. Chaves desconhecidas são rejeitadas, para que um erro de digitação não passe despercebido.
