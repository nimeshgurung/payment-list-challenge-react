# Agent rules

Read `architecture.md` before changing anything.

## Hard rules

- No comments in code, including lint and type suppressions.
- Do not create Markdown files; `README.md`, `architecture.md`, `AGENTS.md`, and the pull request template are the only ones.
- User-facing text comes only from `src/constants/i18n.ts`.
- `shared/types` exports types only: no functions, constants, or schemas.
- A module's `types/` folder holds types used by more than one of its files, with no runtime code; a type used by one file stays in that file, and component props stay with their component.
- No `utils`, `helpers`, or `lib` folder inside a module.
- Before writing a helper: use the platform, then an approved library (`date-fns`, `es-toolkit`) imported one function at a time; put domain logic in module `state/`; put anything left in `src/common/format`.
- Search for an existing function before writing one; duplicates fail the build.
- Import across folders only through `index.ts`; nothing imports upward.
- Tests go through a module's `index.ts`; only reducers, selectors, and formatters are tested directly, in files named `*.property.test.ts`.
- End-to-end flows are named `e2e/*.e2e.ts`, never `.spec.ts` or `.test.ts`.
- Property tests use the global seed in `vitest.setup.ts`; never set a seed per test.
- Run `npm run check` and `npm run e2e`, and fix all failures before reporting done.
