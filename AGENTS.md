# AGENTS.md

## Working with hagos

- Do not post on GitHub yourself (comments, replies, PR edits). `hagos ship` posts replies and updates the PR.

## Notes on this repo

- Tests need local Postgres (`citroen_test` db, see README) and Redis; they use `.env.test`. Run them once with `pnpm test --run`; plain `pnpm test` watches.
