# Agent rules

- Agent rules go in this file. Never add a CLAUDE.md file.

## Notes on this repo

- Every SSR page logs a React hydration mismatch on `useId` ids (`_R_x_` vs `_R_x6_`). It is old and not from a `@devmoods/ui` upgrade: `src/entry-server.tsx` renders the whole `<html>` document, but `src/entry-client.tsx` hydrates only `#root`, so the trees differ.
