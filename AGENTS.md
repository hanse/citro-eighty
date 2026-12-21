# Agent rules

- Agent rules go in this file. Never add a CLAUDE.md file (`src/__tests__/repo.test.ts` fails if one exists).
- Do not commit `.hagos` files, and do not post on GitHub yourself (no `gh pr comment`, `gh pr edit`, `git push`). `hagos ship` pushes, posts the replies and updates the PR.

## Notes on this repo

- Every SSR page logs a React hydration mismatch on `useId` ids (`_R_x_` vs `_R_x6_`). It is old and not from a `@devmoods/ui` upgrade: `src/entry-server.tsx` renders the whole `<html>` document, but `src/entry-client.tsx` hydrates only `#root`, so the trees differ.
