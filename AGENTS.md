# Agent rules

- Agent rules go in this file. Never add a CLAUDE.md file.
- `.hagos` is in `.gitignore`, and that is enough. Do not add tests, lint rules or other handling for `.hagos` files.
- Never log tokens, login codes, emails, the VIN or the location of a car. Log the status code and ids, not a whole response, user or vehicle. The body of an error answer is fine, as in `src/api/enode.ts`.
- Never put a secret in a URL path: the request log has the full path. Send it in the body, or in a query param that `before()` redacts, like `token` or `code`. `/auth/magic-link/:token` breaks this rule; do not copy it. The request log and Sentry hide that token, as it is from `auth.createTemporaryToken()`, but the log of a proxy does not.

## Notes on this repo

- Every SSR page logs a React hydration mismatch on `useId` ids (`_R_x_` vs `_R_x6_`). It is old and not from a `@devmoods/ui` upgrade: `src/entry-server.tsx` renders the whole `<html>` document, but `src/entry-client.tsx` hydrates only `#root`, so the trees differ.
- A fresh worktree has no `node_modules`: run `pnpm install --frozen-lockfile` first. Start the app with `pnpm start` (there is no `dev` script). It uses `PORT` from `.env`, and needs Postgres and Redis running.
- `src/config.ts` reads `.env`, or `.env.test` when `VITEST` is set. `DOTENV_CONFIG_PATH` does nothing: use `VITEST=1 pnpm manage ...` for the test database.
- To see the vehicle page in Chrome without login or Enode, load `/` with an init script that fakes `window.store` and `fetch`. Define `store` with `Object.defineProperty`, a getter that returns `{ user: { id, email } }` and an empty setter, as the page sets `window.store` itself. Answer `/api/vehicles` with a list of vehicles, or with a 502 to see a failed load. This gives one extra hydration error, as the server saw no user.
