# Server modules

Rules live in plain functions. `app.ts` turns them into HTTP. Storage sits behind an interface, so it can be swapped. `server.ts` puts the real parts together. `config.ts` holds every setting. `cli.ts` holds small jobs for the founder.
