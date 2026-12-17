# GraphQL API кошелька

Сервис кошелька на NestJS, GraphQL, Prisma и PostgreSQL. Docker Compose запускает две реплики API за Nginx; обе используют одну базу PostgreSQL.

## Запуск

Нужен Docker Engine с Compose v2. API доступен по адресу `http://localhost:3000/graphql`, проверка готовности сервиса — `http://localhost:3000/healthz`.

```bash
docker compose up --build --scale app=2
```

Либо запустите через Make:

```bash
make up
```

При первом запуске создаётся база, Compose дожидается готовности PostgreSQL, применяет миграции отдельным сервисом и запускает реплики приложения. Начальная миграция добавляет Alice, Bob, Charlie и примеры операций. Учётные данные по умолчанию предназначены для локальной разработки. Чтобы изменить их, задайте в `.env` переменные `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` и `HOST_PORT`.

Остановить сервисы, сохранив данные базы, можно командами `docker compose down` или `make down`. Чтобы также удалить том базы, выполните `docker compose down --volumes` или `make destroy`.

## Запросы GraphQL

Запрос счетов пользователя, балансов, операций и статистики по месяцам:

```graphql
query UserWallet($name: String!) {
  user(name: $name) {
    name
    accounts {
      currency
      balance
      available
      transactions {
        amount
        createdAt
      }
    }
    monthlyStats {
      month
      currency
      income
      expense
      count
    }
  }
}
```

Переменные:

```json
{ "name": "Alice" }
```

Поле `monthlyStats.currency` указывает валюту каждого месячного итога. Данные в разных валютах не суммируются.

Денежные суммы хранятся в PostgreSQL как `NUMERIC(18, 2)`, а вычисления выполняются в целых центах. В `balance` учитываются завершённые входящие и исходящие операции. Из `available` дополнительно вычитаются незавершённые исходящие операции со статусом `HELD`. Удержание считается разрешённым, если у него есть дочерняя операция со статусом `COMPLETED` или `FAILED`. Месячная статистика строится по календарным месяцам UTC: учитываются завершённые внешние операции, переводы между собственными счетами исключаются, возвраты классифицируются по фактическому направлению.

Для изменения баланса доступны следующие мутации. Необязательный ключ идемпотентности позволяет безопасно повторить запрос. Если использовать тот же ключ с другими параметрами, API вернёт конфликт.

```graphql
mutation Deposit {
  deposit(accountId: 101, amount: 25.50, idempotencyKey: "deposit-001") {
    id
    amount
    status
    createdAt
  }
}

mutation Withdraw {
  withdraw(accountId: 101, amount: 10.00, idempotencyKey: "withdraw-001") {
    id
    amount
    status
  }
}

mutation Transfer {
  transfer(
    accountFromId: 101
    accountToId: 201
    amount: 5.00
    idempotencyKey: "transfer-001"
  ) {
    id
    amount
    status
  }
}
```

При списании и переводе строки участвующих счетов блокируются по возрастанию ID внутри транзакции базы данных. Перед записью завершённой операции сервис проверяет доступный баланс. Для перевода нужны разные счета в одной валюте.

## Результаты запросов

В [успешном запуске Compose-проверки](https://github.com/pipapaparapo2024/wallet-graphql/actions/runs/49851945275) были запущены две реплики приложения и выполнен запрос выше для Alice, Bob и Charlie. Ниже приведены точные JSON-ответы API из этого запуска.

### Alice

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "currency": "USD",
          "balance": 5723.68,
          "available": 5423.68,
          "transactions": [
            {
              "amount": 9.97,
              "createdAt": "2026-12-01T08:00:00.000Z"
            },
            {
              "amount": 200,
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": 500,
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": 2500.1,
              "createdAt": "2026-03-12T09:00:00.000Z"
            },
            {
              "amount": 1000,
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": 25,
              "createdAt": "2026-03-09T10:00:00.000Z"
            },
            {
              "amount": 25,
              "createdAt": "2026-03-08T10:00:00.000Z"
            },
            {
              "amount": 64.5,
              "createdAt": "2026-03-07T10:00:00.000Z"
            },
            {
              "amount": 80,
              "createdAt": "2026-03-06T10:00:00.000Z"
            },
            {
              "amount": 300,
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": 100,
              "createdAt": "2026-02-28T22:00:00.000Z"
            },
            {
              "amount": 1100,
              "createdAt": "2026-02-20T12:00:00.000Z"
            },
            {
              "amount": 75.25,
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": 150,
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": 33.33,
              "createdAt": "2026-02-12T10:00:00.000Z"
            },
            {
              "amount": 33.33,
              "createdAt": "2026-02-11T10:00:00.000Z"
            },
            {
              "amount": 33.33,
              "createdAt": "2026-02-10T10:00:00.000Z"
            },
            {
              "amount": 49.99,
              "createdAt": "2026-02-03T11:00:00.000Z"
            },
            {
              "amount": 12.34,
              "createdAt": "2026-02-01T04:30:00.000Z"
            },
            {
              "amount": 0.3,
              "createdAt": "2026-02-01T00:00:00.000Z"
            },
            {
              "amount": 20,
              "createdAt": "2026-01-31T23:59:59.999Z"
            },
            {
              "amount": 50,
              "createdAt": "2026-01-25T11:00:00.000Z"
            },
            {
              "amount": 199.99,
              "createdAt": "2026-01-20T14:00:00.000Z"
            },
            {
              "amount": 2500.1,
              "createdAt": "2026-01-15T09:00:00.000Z"
            },
            {
              "amount": 1000,
              "createdAt": "2026-01-10T12:00:00.000Z"
            },
            {
              "amount": 45.67,
              "createdAt": "2026-01-06T03:00:00.000Z"
            },
            {
              "amount": 45.67,
              "createdAt": "2026-01-05T18:00:00.000Z"
            },
            {
              "amount": 0.2,
              "createdAt": "2026-01-02T10:05:00.000Z"
            },
            {
              "amount": 0.1,
              "createdAt": "2026-01-02T10:00:00.000Z"
            },
            {
              "amount": 2500.1,
              "createdAt": "2025-12-15T09:00:00.000Z"
            }
          ]
        },
        {
          "currency": "USD",
          "balance": 501.23,
          "available": 301.23,
          "transactions": [
            {
              "amount": 200,
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": 500,
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": 1.23,
              "createdAt": "2026-02-01T00:00:01.000Z"
            },
            {
              "amount": 1000,
              "createdAt": "2026-01-10T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": 972.62,
          "available": 972.62,
          "transactions": [
            {
              "amount": 500,
              "createdAt": "2026-04-02T10:00:00.000Z"
            },
            {
              "amount": 0.1,
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": 0.7,
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": 19.99,
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": 19.99,
              "createdAt": "2026-02-24T10:00:00.000Z"
            },
            {
              "amount": 19.99,
              "createdAt": "2026-02-23T10:00:00.000Z"
            },
            {
              "amount": 19.99,
              "createdAt": "2026-02-22T10:00:00.000Z"
            },
            {
              "amount": 1012,
              "createdAt": "2026-02-20T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": 0,
          "available": 0,
          "transactions": []
        }
      ],
      "monthlyStats": [
        {
          "month": "2025-12",
          "currency": "USD",
          "income": 2500.1,
          "expense": 0,
          "count": 1
        },
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 2550.4,
          "expense": 265.66,
          "count": 7
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": 1012,
          "expense": 59.97,
          "count": 4
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 226.77,
          "expense": 1212.33,
          "count": 10
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": 20.69,
          "expense": 0.1,
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 2500.1,
          "expense": 64.5,
          "count": 2
        },
        {
          "month": "2026-12",
          "currency": "USD",
          "income": 0,
          "expense": 9.97,
          "count": 1
        }
      ]
    }
  }
}
```

### Bob

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        {
          "currency": "USD",
          "balance": 620.57,
          "available": 560.57,
          "transactions": [
            {
              "amount": 400,
              "createdAt": "2026-04-20T10:00:00.000Z"
            },
            {
              "amount": 400,
              "createdAt": "2026-04-05T10:00:00.000Z"
            },
            {
              "amount": 10,
              "createdAt": "2026-03-19T10:00:00.000Z"
            },
            {
              "amount": 60,
              "createdAt": "2026-03-18T10:00:00.000Z"
            },
            {
              "amount": 0.1,
              "createdAt": "2026-03-17T10:00:00.000Z"
            },
            {
              "amount": 0.1,
              "createdAt": "2026-03-16T10:00:00.000Z"
            },
            {
              "amount": 0.1,
              "createdAt": "2026-03-15T10:00:00.000Z"
            },
            {
              "amount": 400,
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": 88.88,
              "createdAt": "2026-03-01T07:59:59.999Z"
            },
            {
              "amount": 500,
              "createdAt": "2026-02-18T12:00:00.000Z"
            },
            {
              "amount": 75.25,
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": 150,
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": 125,
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": 250,
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": 1800,
              "createdAt": "2026-01-15T09:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": 309.4,
          "available": 309.4,
          "transactions": [
            {
              "amount": 0.1,
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": 0.7,
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": 50,
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": 200,
              "createdAt": "2026-02-19T10:00:00.000Z"
            },
            {
              "amount": 460,
              "createdAt": "2026-02-18T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": 150,
          "available": 116.67,
          "transactions": [
            {
              "amount": 100,
              "createdAt": "2026-03-04T10:00:00.000Z"
            },
            {
              "amount": 33.33,
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": 50,
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": 200,
              "createdAt": "2026-02-19T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 1800,
          "expense": 250,
          "count": 2
        },
        {
          "month": "2026-02",
          "currency": "EUR",
          "income": 460,
          "expense": 0,
          "count": 1
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 125,
          "expense": 575.25,
          "count": 3
        },
        {
          "month": "2026-03",
          "currency": "EUR",
          "income": 0.1,
          "expense": 0.7,
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 10,
          "expense": 489.18,
          "count": 6
        },
        {
          "month": "2026-04",
          "currency": "USD",
          "income": 400,
          "expense": 400,
          "count": 2
        }
      ]
    }
  }
}
```

### Charlie

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        {
          "currency": "USD",
          "balance": 1047.23,
          "available": 1047.23,
          "transactions": [
            {
              "amount": 5000,
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": 120,
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": 120,
              "createdAt": "2026-02-06T10:00:00.000Z"
            },
            {
              "amount": 120,
              "createdAt": "2026-02-05T10:00:00.000Z"
            },
            {
              "amount": 125,
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": 77.77,
              "createdAt": "2026-01-22T10:00:00.000Z"
            },
            {
              "amount": 250,
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": 1000,
              "createdAt": "2026-01-01T01:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": 0,
          "available": 0,
          "transactions": [
            {
              "amount": 300,
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": 300,
              "createdAt": "2026-03-04T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "currency": "USD",
          "income": 1250,
          "expense": 77.77,
          "count": 3
        },
        {
          "month": "2026-02",
          "currency": "USD",
          "income": 0,
          "expense": 245,
          "count": 2
        },
        {
          "month": "2026-03",
          "currency": "USD",
          "income": 120,
          "expense": 0,
          "count": 1
        }
      ]
    }
  }
}
```

## Проверки

GitHub Actions выполняет проверку кода и сборку, поднимает Compose-стек с двумя репликами, проверяет их состояние и запрашивает балансы всех трёх пользователей. Workflow можно запустить вручную через `workflow_dispatch` во вкладке Actions или отправить изменения в ветку `main`.
