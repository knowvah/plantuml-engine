# Batch 2: retire the tier

| ID | Description | Agent | Writes | Depends on | Done |
|---|---|---|---|---|---|
| T6 | Description | typescript-pro | `description-caller-{links,note}.ts` (delete), `description-svek-pass.ts`, `description-elk-links.ts`, `renderer-entity.ts`, `renderer-cluster.ts`, `layout-package-style.ts`, `index.ts` | T5 | [x] |
| T7 | State | typescript-pro | `state-svek-caller-theme.ts` (delete), `state-svek-composite.ts`, `state-{box,pseudo,arrow,cluster}-style.ts`, `state-composite-pass.ts` | T6 | [x] |
| T8 | Class | typescript-pro | `class-image-{style,fonts}.ts`, `class-{link,group,description}-looks.ts`, `class-{port-style,shape-leaf,object-value}.ts`, `renderer-body-enhanced.ts`, and the callers of the `styled*` helpers | T7 | [x] |
| T9 | Core | typescript-pro | `style-caller-{theme,tier,class-fields}.ts` and their tests (delete) | T8 | [x] |

Serial. The tier is dead after T5, so each task deletes code and **no render changes in any mode**: `compare` and all five
`equal` runs give the same result before and after.

## What each task does

- Replace `callerThemeValue(theme, query, pname, value, legacy) ?? styled` with `styled`, and drop the `theme` and `legacy`
  parameters that only the tier used.
- Keep a `legacy` value where the reader has no style at all: a hand-built AST with no core entity (csq D2, dsq T5). Name that
  case in the doc comment, which today says "caller tier".
- Delete a helper, a type or a theme reader left without a caller. Grep `src` and `tests` first.
- Move or delete the tests of a deleted module: `caller-link-fonts`, `caller-link-note-builder`,
  `description-caller-theme-dark` (T6), `state-svek-caller-theme` (T7), `style-caller-*` (T9). Keep what they assert about the
  ruled behaviour, now through `renderSync`.

**T6 also:** `description/index.ts#layoutSync` annotates every document; the `builderAt !== undefined ||` guard goes.
`applyCallerPackageSymbols` goes: a caller's `packageStyle` is now a `skinparam` the parse sees
(`CommandPackageWithUSymbol.java:194-202`).

**T7 also:** keep `southCapInk` on its merged-style path only (`state-composite-pass.ts#withSouthCapInk`).

**T9 also:** `isUntouchedDefault` and the untouched default builder in `style-element-scope.ts` stay only if a reader that has
nothing to do with a caller theme uses them. If one does, move it to a module named for that use.

## Acceptance, per task
- Given `grep -rnE "callerTheme|CallerTheme|style-caller|elementsReplaced" src/diagrams/<engine>` (T9: `src`), then it prints
  nothing.
- Given `compare` and the five `equal` runs, then their output equals the batch 1 close's, line for line.
- Given a hand-built AST with no entity, then the unit tests that draw one still pass unchanged.

Observability: N/A. Rollback: Reversible.
