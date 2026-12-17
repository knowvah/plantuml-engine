# svg-sprite-text-fill (stf)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #239 (2026-11-23 upstream parity audit). Planned unattended on 2026-12-15 at
`feature/parity-queue` `00c130397`.

## Objective

In an SVG sprite drawn by the Nano parser, a `<text>` with no fill (none on the text, its `<g>` ancestors or its
`style=`) draws white here and black in the jar. Upstream `d65e76ebf` (in the pin `1b659af4e`) made
`SvgNanoParser.java:310` read `fontColor == null ? HColors.BLACK : HColorSet.instance().getColorOrWhite(fontColor)`;
the port, `src/core/klimt/sprite/svg-nanoparser-shapes.ts:271`, still sends `undefined` to `getColorOrWhite`, which
returns white. This mission mirrors that line (D1) and holds eight authored rows in a new all-zero gate (D2: six planned, two push-forward rows, journal row 3).

**Done when**
- [x] The issue's repro (`unset`) renders at 0 diffs against the jar.
- [x] The unset, set and invalid fill cases, plus group, style and upstream's CSS-only sprite, are authored fixtures
      with jar oracles, held at 0 diffs by `svg-sprite-text-fill.authored.test.ts`.
- [x] No conformant row or pinned golden is lost (render-hash diff, survey verdicts).

## Starting state, measured 2026-12-15 on `00c130397`

| Row | Jar `<text>` fill | Ours | Diffs |
|---|---|---|---|
| `unset` | `#000` | `#FFF` | 1 |
| `css-only-nano` | `#000`, `#000` | `#FFF`, `#FFF` | 2 |
| `set`, `invalid`, `group`, `style` | `#F00`, `#FFF`, `#00F`, `#0F0` | same | 0 |

Measured with `compareSvg(…, 'deterministic')` on `renderSync` + `DeterministicMeasurer`. The fixtures and their jar
SVGs were staged at planning and now live in `tests/fixtures/svg-sprite-text-fill/` (the byte-identical planning
copies were removed in review, 2026-12-15). A reverted planning prototype of D1 took all six planned rows to 0 and moved none of the 37 `render-hash.mts` rows (journal row 0, with the test/lint baseline).

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `svg-sprite-text-fill/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- No new export is planned; if one appears, run `npm run catalog` (drift-gated).

## Measurement commands

Type every command literally, from the repo root.

- **Render hashes:** `npx tsx plans/svg-sprite-text-fill/measurements/render-hash.mts /tmp/stf-<tag>.json`, then
  `diff` two runs. Needs `tests/corpus` (`python3 scripts/populate-corpus.py` if missing).
- **Gate:** `npx vitest run tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts --coverage.enabled=false`
  and read the collected count (9 tests: rows-on-disk + 8 rows; 7 and 6 at planning).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.
- **Survey, at exit:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar and you cannot state its mechanism with
   `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D4. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change, or a fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz` or
   `~/git/plantuml`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A moved render hash that is an improvement: measure it against its oracle, journal the row and its new diff count.
- A separate mechanism found on the way (for example a SAX-parser text fill, D4): measure it, file a `queue:ready`
  issue with the measurement and `file:line` per the filing rules, continue.

## Push-forward (decide, journal, continue)

- Authoring an extra row for a branch `drawText` reads (a `fill=` on a `<g>` two levels up, `fill="none"` on the
  text), each with its jar oracle, each joining the gate only at 0 diffs; otherwise measured and journaled.
- Rewording a comment the change makes stale (the local `getColorOrWhite`'s "absent resolves to white").
- Rerunning a timed-out vitest or survey at lower load before calling the timeout a finding.

## Blast radius

- **Data model / API:** none. `svg-nanoparser-shapes.ts` is internal; `dist/*.d.ts` must not move.
- **Dependencies:** nothing new.
- **Behaviour:** only a Nano-parsed sprite `<text>` with no fill anywhere: white becomes black. A set or invalid fill
  resolves as before.

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief, baseline hashes | [x] |
| [batch-1](batch-1/overview.md) | T1 mirror `SvgNanoParser.java:310`, authored gate | [x] |
| [batch-exit](batch-exit/overview.md) | T2 prove what moved, notes | [x] |
| [batch-squash](batch-squash/overview.md) | T3 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-15)

- **Tasks:** 4 of 4 (T0-T3). T1 mirrored `SvgNanoParser.java:310` per D1; the gate holds 8 rows, not 6: the
  push-forward rows `group-nested` and `fill-none` were authored, measured at 0 diffs and joined it (gate count 9).
- **Decisions:** journal rows 2-9, 12. Row 4 kept the now-unreachable `undefined` arm of the local
  `getColorOrWhite`; the review dropped it and typed the parameter `string`, the literal mirror of
  `HColorSet.java:58-62` (row 12, D1 consequences amended). Row 8: four class rows timed out under an
  environmental load of ~148 and were conformant on a re-survey at low load.
- **Gates:** green at every batch close (rows 1, 6, 10). Render hashes: 37 base rows unchanged, 8 new. Survey:
  `verdict-diff.mjs` exit 0. `dist/*.d.ts` unchanged.
- **Follow-ups:** none filed. The SAX parser matched the jar on the same cases (row 5). Two stale comments in
  `ColorResolver.ts` are in `.agent-notes/stf-sprite-color-comments.md`.
