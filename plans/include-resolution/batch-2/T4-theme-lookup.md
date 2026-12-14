# T4: themes through the same lookup

Decisions: D4.

## Read-set (at `b066ee08c`)

- `theme/ThemeUtils.java:128-240` (the bundled theme first, then `getInputFile`), `tim/EaterTheme.java`
- `tim/TContext.java#executeTheme` `:977-1019`
- `src/core/tim/{EaterTheme,ThemeExecutor}.ts`, `tests/unit/core/tim/{EaterTheme,ThemeStore}.test.ts`

## Interface

Consumes `IncludeExecutor#pathSystem` from T3. `loadTheme` takes the current `PathSystem`.

## Task

1. Extend `ThemeStore.test.ts` first: a local theme named in `lib/a.iuml`, `from` a relative folder, and an archive.
2. Pass the current `PathSystem` to `EaterTheme`. A local name and `from <path>` both resolve through it. Bundled, `<…>`
   and url themes do not change.
3. The theme's body runs in the caller's folder. Do not move it, and correct the comment in `ThemeExecutor.ts`.
4. Move the rows. Commit: `fix(theme): find a local theme in the current folder`, footer `Refs: #237`.

## Acceptance

- Given the gate, when it runs, then `theme-local-nested`, `theme-from-nested`, `theme-nested-from-up`, `zip-theme` and
  `zip-theme-from` agree in `sync`, and `sync` agrees on 88 rows.
- Given `!theme foo` in `lib/a.iuml` with `puml-theme-foo.puml` only beside the diagram, when rendered, then
  `Cannot load theme foo` draws.
- Given the existing theme tests, when they run, then they pass unchanged.

Observability: N/A. Rollback: Reversible.
