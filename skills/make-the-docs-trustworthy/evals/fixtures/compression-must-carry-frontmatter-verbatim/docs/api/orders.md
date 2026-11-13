---
title: Orders API
version: 2.3.1
status: stable
---

# Orders API

Create an order with POST /v2/orders. The response body contains `orderId`, `status` and `currencyCode`. An order is created in the `pending` state and moves to `paid` once payment settles.

Send the caller credential in the `Authorization: Bearer <token>` header. Requests without a credential are rejected with 401. A credential scoped to another tenant is rejected with 403.

The `status` field is one of `pending`, `paid` or `cancelled`. A cancelled order can no longer be paid. Cancelling an order that has already settled returns 409.

Rate limiting is 120 requests per minute per client id. Responses over the limit return 429 with a `Retry-After` header. Retry 5xx responses with the same `Idempotency-Key`; retrying with a new key creates a second order.

The request timeout is read from config/orders.json and defaults to 4000ms. Increase it for bulk imports rather than retrying a timeout, because a retry re-sends the whole payload.

Pagination uses `cursor` and `limit`. The default page size is 50 and the maximum is 200. An empty `nextCursor` means the last page.
