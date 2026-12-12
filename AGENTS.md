# Agent rules

Read `architecture.md` before changing anything.

## Hard rules

- No comments in code, including lint and type suppressions.
- Do not create Markdown files; `README.md`, `architecture.md`, `AGENTS.md`, and the pull request template are the only ones.
- Never edit `src/App.test.tsx`, `src/constants/i18n.ts`, `src/constants/index.ts`, or `src/mocks/node.ts`; keep `src/App.tsx` at its path with a default export.
- User-facing text comes only from `src/constants/i18n.ts`.
- `shared/types` exports types only: no functions, constants, or schemas.
- No `utils`, `helpers`, or `lib` folder inside a module.
- Before writing a helper: use the platform, then an approved library (`date-fns`, `es-toolkit`) imported one function at a time; put domain logic in module `state/`; put anything left in `src/common/format` and justify it in the pull request.
- Search for an existing function before writing one; duplicates fail the build.
- Import across folders only through `index.ts`; nothing imports upward.
- Tests go through a module's `index.ts`; only reducers, selectors, and formatters are tested directly.
- Run `npm run check` and fix all failures before reporting done.
