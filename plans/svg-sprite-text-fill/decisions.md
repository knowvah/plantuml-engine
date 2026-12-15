# Decisions — svg-sprite-text-fill (stf)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #239. Each decision took the planner's recommendation; the rejected
options and the evidence are recorded so the maintainer can audit them.

### D1. An unset text fill resolves to a local `BLACK` constant, not through `getColorOrWhite`

**Question.** How does `drawText` (`src/core/klimt/sprite/svg-nanoparser-shapes.ts:252-278`) express upstream's
`fontColor == null ? HColors.BLACK : HColorSet.instance().getColorOrWhite(fontColor)`
(`SvgNanoParser.java:310`, added by upstream `d65e76ebf`, an ancestor of the pin `1b659af4e`, `oracle/pin.json`)?

- **A (taken).** In `drawText`, `fontColor === undefined ? BLACK : getColorOrWhite(fontColor)`, with
  `const BLACK: ResolvedColor = { r: 0, g: 0, b: 0, a: 255 }` beside the file's existing `WHITE` constant, citing
  `HColors.java:86` (`BLACK = (HColorSimple) set.getColorOrWhite("#000000")`). Same shape as the upstream line, and
  the same `ResolvedColor` channel the file already uses for `WHITE` (lines 29-36).
- **B (rejected).** Change the local `getColorOrWhite(undefined)` to return black. It would no longer mirror
  `HColorSet#getColorOrWhite`, whose name and contract it carries, and the null test belongs to `drawText` upstream,
  not to the colour set.
- **C (rejected).** Convert `HColors.BLACK` (`src/core/klimt/color/HColors.ts:42`, an `HColorSimple`) to the
  `ResolvedColor` this file uses, with `HColors.BLACK.getAwtColor()` (`src/core/klimt/color/HColorSimple.ts:134`),
  the same `{ r: 0, g: 0, b: 0, a: 255 }`. Rejected so the file keeps one colour model: its `WHITE` is already a local
  `ResolvedColor` (as in `ColorResolver.ts` and `SvgNanoParser.ts`), and `BLACK` sits beside it. (Amended 2026-12-15,
  review: this option first said "no converter exists in this file's imports"; `getAwtColor` is that converter.)

**Evidence.** Planning measured both paths (2026-12-15, base `00c130397`): the jar draws `fill="#000"` for the
unset row; ours draws `fill="#FFF"`, the only diff. The invalid row (`fill="notacolor"`) is `#FFF` in both, so the
`getColorOrWhite` branch stays unchanged.

**Consequences.** One line of behaviour in one function. The local `getColorOrWhite`'s comment (lines 72-81), which
says absent resolves to white, keeps its meaning for the function itself, but `drawText` no longer reaches that branch
for an absent fill: say so in the comment.

*Amended 2026-12-15 (review, journal row 12):* the `undefined` arm is gone. With `drawText` sending an absent fill to
`BLACK`, no caller reached it, and upstream's `getColorOrWhite(String)` has no such arm (`parseColor(null)` throws at
`HColorSet.java:79`), so the local function now takes `code: string`, as `ColorResolver.ts`'s own copy does. The
`drawText` expression chosen above is unchanged.

### D2. The rows are held in a new all-zero authored gate

**Question.** Where do the issue's "unset, set and invalid fill cases as authored fixtures" live?

- **A (taken).** `tests/fixtures/svg-sprite-text-fill/<row>.puml` + `<row>.svg` (jar, `scripts/oracle-render.sh`),
  gated by `tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts` through `describeAuthoredRows`
  (`tests/helpers/authored-rows.ts:30`), the helper for a gate whose rows are all at 0 diffs.
- **B (rejected).** Promote rows into `oracle/goldens/svg-sequence/ratchet.json`. That ratchet is for corpus rows
  drawn from the `sequence` dot-cache bucket (`oracle/goldens/svg-sequence/README.md`, "Layout"), not authored rows.
- **C (rejected).** A unit test only. The issue's "done when" names authored fixtures, and CLAUDE.md says to author
  `.puml` fixtures and generate oracles rather than verify synthetically.

**Rows (6; 8 after T1, amended 2026-12-15).** `group-nested` and `fill-none` joined at T1 (journal row 3). `unset` (the issue's repro), `set` (`fill="#FF0000"` on the text), `invalid` (`fill="notacolor"`),
`group` (`<g fill="#0000FF">` around the text: the `stackG` walk, `SvgNanoParser.java:340-355`), `style`
(`style="fill:#00FF00"`), and `css-only-nano`: upstream's own `src/test/resources/svg-sprites/svg2GroupsWithStyle.puml`
with its `!pragma svgparser sax` line removed, the case the upstream commit message names (the Nano parser ignores
`<style>`, so both texts have no fill). Planning diffs on the base: `unset` 1, `css-only-nano` 2 (both `text/@fill`
`#FFF` vs `#000`), the other four 0.

### D3. No pinned golden or corpus verdict is expected to move

**Evidence.** Every `oracle/goldens/**/in.puml` holding `<text` was read: each sets a fill on the text or an ancestor
`<g>` (for example `svg-class/unknown/nulevu-49-bovi390`, whose unfilled text sits in a filled group), or runs the SAX
parser (`svg-sequence/vivava-25-vuba802`, `saroli-53-vafu511`: `!pragma svgparser sax`), which this change does not
touch. `measurements/render-hash.mts` proves it on the whole tree (T0 base, T2 after). A moved hash outside this
brief's rows is measured, not assumed: an improvement is kept and journaled; a lost conformant row is stop 1.

### D4. The SAX parser is out of this change

`SvgSaxParser` (`src/core/klimt/sprite/sax/`) is a separate upstream class; `d65e76ebf` touched only
`SvgNanoParser.java`. If a SAX text with no fill disagrees with the jar, that is a separate mechanism: measure it with
an authored probe, and file it (FILING_RULES) rather than fold it in.
