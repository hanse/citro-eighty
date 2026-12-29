# Citro 80.

Integrate with you Citroën EV to automatically stop charging at a battery level you choose, e.g. 80%.

<img src="./public/screenshot.png" width="320" />

## Why?

Citroën doesn't allow you to set a charging limit in their own app, so here we are.

## Tests

The tests need Node 26, and Postgres and Redis running locally. They use their own database, `citroen_test` (see `.env.test`). Make it once:

```sh
createdb -h localhost -O citroen citroen_test
VITEST=1 pnpm manage migrate init
VITEST=1 pnpm manage migrate up
```

`VITEST=1` makes the command read `.env.test`. Without it, it reads `.env` and runs on your own database.

Then run `pnpm test`.
