# Batch 3: authored gate

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T7 | `error-trace` fixtures and gate | inline | `tests/fixtures/error-trace/`, `tests/oracle/svg-conformance/error-trace.authored.test.ts` | T6 | [x] |

## T7

Move the shapes of `measurements/probes/` into `tests/fixtures/error-trace/`, each with its jar `.svg` from
`scripts/oracle-render.sh`. Re-render them; do not copy the planning SVGs on trust. Add shapes the Java suggests and the
probes lack: a listing over 40 lines that came from an include, a failing line inside an included `<style>`, a nested
include (two `[From` parents), a `!startsub`, a multi-line command that fails inside a procedure. Render each new one
with the jar first.

Shape of the gate: `object-colour-refusal.authored.test.ts` (error page drawn once, label, every `(line N)`, Welcome,
`nonFooterDiffs` empty). Render each row with **both** `renderSync` and `await render`, and assert the two are equal.
Local includes come from a small store over the fixture directory. `second-block` uses `renderAll`.

Acceptance:

- Given each row, when rendered either way, then only footer diffs remain against its jar SVG.
- Given the repository at `<base>`, then the gate is red for every row that has a stripped or expanded line (check a
  few by reverting locally).

A new tree under `tests/fixtures/` is not walked by the routing and refusal gates, which read `test-results/dot-cache`.
Do not add one there. Batch close: full gates. Observability: N/A. Rollback: Reversible.

Commit: `test(error): gate error-page traces against the jar` · `Refs: #287, #371`.
