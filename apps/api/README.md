# API

The server. A modular monolith: each folder in `src` is one module. In production it also gives out the web app.

| Route | Does |
|---|---|
| GET /health | Says the server is up |
| GET /api/catalog | Shops and clothes |
| GET /api/products/:id/photo/:photoId | One garment photo |
| POST /api/orders | Places an order. Our price is used. Repeats of the same id make one order |
| GET /api/orders/:id | Follow an order. The id is long and random, and only she has it |
| POST /api/orders/:id/feedback | "Did it fit?" |
| /api/handoffs | A locked look, from a shop mirror to her phone |
| POST /api/events | Adds one to a daily total |
| /api/desk/... | The shop desk. Needs the shop's key |
| /vision-api/... | Passes scan pictures to the vision service |

Rules for who may order what: `orders/place-order.ts`. Settings: `config.ts`. How to run it: [run and deploy](../../docs/architecture/run-and-deploy.md).
