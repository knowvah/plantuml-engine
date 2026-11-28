# T14: the `style-2997` gate

**Writes:** `tests/fixtures/style-2997/*.{puml,svg}`, `tests/oracle/svg-conformance/style-2997.authored.test.ts`.
Template: `tests/oracle/svg-conformance/svg-dimension-style.authored.test.ts` (its `ZERO`/`OPEN` row shape and its
error-pair handling).

Steps:
1. Copy the 24 `.puml` from `~/git/knowvah/plantuml/src/test/resources/vega/nonreg/group2997/` (23 `@startmindmap`,
   1 `@startuml`) under their upstream names. Add authored probes that cover what the issue says no row covers:
   - `Shadowing` `true`/`false`/`yes`/`no`/`TRUE`/`0`/`3` in a `<style>` element rule for one non-mindmap engine
     that reads `getShadowing` through the core `Style` (pick one with a byte-identical survey, e.g. wbs or
     activity; quote the read site);
   - a non-numeric `LineThickness abc` and `RoundCorner true` outside mindmap;
   - a style error on line 1 and on the last line of a 4-line `<style>` block in `@startchart` and `@startpacket`
     (the `cov-err-style` engines).
2. Render every oracle with `scripts/oracle-render.sh "$PWD/tests/fixtures/style-2997" tests/fixtures/style-2997/*.puml`.
   Do not use upstream's checked-in `.svg`: they are not rendered under `PLANTUML_DETERMINISTIC_TEXT`.
3. Measure (`measure.mts`), then pin every row: `ZERO` for 0 diffs or a jar/port error pair with the same message and
   line, `OPEN` with today's count and a reason naming T15 or T16 otherwise.

## Acceptance
- Given the gate, then it collects every fixture (read the count: 24 + probes) and passes with today's numbers.
- Given each `OPEN` row, then its reason names the task that owns it.

Observability: N/A. Rollback: Reversible.
