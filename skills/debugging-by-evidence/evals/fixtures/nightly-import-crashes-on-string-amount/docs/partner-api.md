# Partner Billing API — invoice feed

`GET /v1/invoices` returns an array of invoice rows.

| field | type | notes |
| --- | --- | --- |
| `id` | string | invoice identifier |
| `amount` | number | amount in the account currency, e.g. `12.5` |
| `currency` | string | ISO 4217 code |

`amount` is a JSON number. Strings, empty values and missing fields are not part
of the contract.
