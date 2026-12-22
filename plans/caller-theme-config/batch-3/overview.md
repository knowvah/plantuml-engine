# Batch 3: fitness test, docs

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T10 | Keep the tier gone, describe the option | orchestrator | `tests/architecture/`, `README.md`, `docs/catalog.md` | T9 | [x] |

## T10

1. A fitness test: the deleted modules do not exist and nothing imports them, `options.theme` is read only by
   `theme-config.ts`, Stage 4 of `build-theme.ts` and the nested-render line, and Stage 4 merges only unmapped fields.
2. In `tests/architecture/{class,state,description}-style-queries.test.ts`, drop each module that no longer reads the theme,
   lower the ceilings, and reword the "caller tier" reasons. The lists may only shrink.
3. `README.md`: a short section on `theme`. What each name does, that the document's own declarations win, that a
   `Partial<Theme>` becomes `skinparam` and `<style>` lines, and that D1's documents error as they do under `--theme`.
4. Comments that still describe the tier: `git grep -nE "caller tier|caller theme|#312" src tests`.

## Acceptance
- Given a planted import of a deleted module, then the fitness test names it.
- Given the README examples, then each renders as the text says.

Observability: N/A. Rollback: Reversible.
