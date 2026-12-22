# API

Catalog and orders. A modular monolith: each folder in `src` is one module.

| Route | Does |
|---|---|
| GET /health | Says the server is up |
| GET /api/catalog | Shops and products |
| POST /api/orders | Places an order. Our price is used. Repeats of the same id make one order |

**Demo only:** orders are kept in memory and are lost on restart. Postgres is the next task.
