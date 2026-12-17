# stdlib-json-channel (sjc)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #249 (2026-11-23 upstream fixture sweep). Planned unattended on 2026-12-15 at
`feature/parity-queue` `513256af4`.

## Objective

`%load_json('<bundle/x.json>')` answers `{}` in the port, so the stdlib `all.puml` files that drive their includes
from a JSON index (`office`, `awslib14`, `material7.4.47`, `azure`) include nothing. The jar resolves the bracket form
through `Stdlib.getJsonResource` (`LoadJson.java:170-172` → `Stdlib.java:117-138`), reading each bundle's **JSON
channel** (`SpmChannel.JSON`, `SpmChannel.java:55`), which upstream's encoder fills with every `.json` file of the
bundle (`plantuml-stdlib` `SpmBuilder.java:70-110`). The port has no JSON channel at all: `read-bundle.ts` and
`scripts/stdlib-assets-store.ts` keep only `.puml`, `BundleData` has no field for it, and nothing wires
`TimEnvironment#getStdlibJsonResource` (default `() => undefined`, `TimEnvironment.ts:145`). This mission ports the
channel end to end: data model, lookup semantics (including the jar's crash), the sync seam, the async prefetch, and
the published packages.

**Done when**
- [ ] The 22 rows in [measurements/baseline-22-rows.txt](measurements/baseline-22-rows.txt) (`vega/stdlib/office/T21.0*`,
      `vega/stdlib2/office/T19.0*`, `stdlib/gcp/T15.01`, `stdlib2/gcp/T14.01`, `stdlib2/material7.4.47/T18.05`,
      `T18.08`) are at 0 `compareSvg` diffs under `renderSync` with the eager fixture store (T2), and under `render()`
      with an eager `includeStore` and with a `stdlibRegistry` (T3).
      **Partial:** `renderSync` and `render()` + eager `includeStore` hold, 22/22 at 0. `render()` + `stdlibRegistry`
      alone is **blocked by #374** (needs ruling): the computed `!include <bundle/$x>` that `all.puml` issues from
      the JSON is not prefetched. Those rows are `it.todo` (journal rows 5-6).
- [x] The 16 edge rows of [measurements/edge-report.txt](measurements/edge-report.txt) agree with the jar: the same
      `%json_key_exists`/`%size` answer, or an error page where the jar crashes (T1, T2).
- [x] The 15 rows of the same probe already at 0 diffs stay at 0, and the 6 rows of other mechanisms (azure `*-azure-iot`, material fills) keep their diff counts (no lost conformant row).
- [x] The published `@knowvah/plantuml-stdlib-aws` remote manifest carries `awslib14`'s `all.json` (T4).
- [x] Four gates green; `dist/*.d.ts` changes are additive optional members only.

## Starting state, measured 2026-12-15 on `513256af4`

| Rows | Ours now | With a prototype seam (mocked `getStdlibJsonResource`, no `src/` write) |
|---|---|---|
| 22 rows above | 203..884 diffs; office pages 23..332 px short, gcp a 358×302 black page, listsprite 21 px tall | **0 diffs, all 22** |
| azure `T06.01`/`T04.01` (`*-azure-iot`) | 12 diffs (`rect` height 44 vs 52) | unchanged: not this mechanism |
| material `T20.03/04`, `T18.03/04` | 3-4 diffs (sprite fill `#000` vs `#00F`/`#F00`) | unchanged: #253's area |
| 15 other rows | 0 | 0 |

Probe: [measurements/probe.test.ts.txt](measurements/probe.test.ts.txt) and [proto.test.ts.txt](measurements/proto.test.ts.txt) (stored as `.txt` so vitest and eslint skip them)
(inputs: front matter stripped, staged in `/tmp/pm249/in`; oracles via `scripts/oracle-render.sh`).

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `stdlib-json-channel/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- New exports under `src/` (T1, T3): run `npm run catalog` (drift-gated) in the same commit.
- Package generator changes (T4): `npm run build:stdlib` regenerates `packages/*/generated/` (gitignored).
- A `TestTimeoutError` under high load is not a finding: rerun that file alone at lower load.

## Measurement commands

Type every command literally, from the repo root.

- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves. A jar crash leaves no SVG: the edge report records the stderr; pin those rows as "ours
  draws an error page", not by SVG.
- **Conformance:** `compareSvg(ours, jar, 'deterministic').diffs` at `[]`
  (`tests/unit/repin-1b659af4e-fixtures.test.ts:45-48` is the pattern).
- **Re-probe:** copy `measurements/probe.test.ts.txt` to `/tmp/<dir>/probe.test.ts` after `plans/stdlib-json-channel/measurements/stage.sh` re-stages `/tmp/pm249/in` and `/tmp/pm249/jar`, run `npx vitest run --root / <copy>
  --coverage.enabled=false`; it writes `report.txt` beside its `OUT`.

## Stop conditions (halt, journal, report)

1. A row of the 22 stays non-zero after T2/T3 for a reason other than the JSON channel: enter diagnosis
   (`~/.claude/rules/diagnosis.md`), state the mechanism with `file:line`; file it per the filing rules and halt
   only if it needs a decision D1-D6 do not cover.
2. A previously conformant row (the 15 above, or any ratchet row) loses conformance.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
5. A `dist/*.d.ts` change that is not an added optional member, or a removed/renamed export.
6. A fix that needs a write to `@knowvah/dot-engine`, `~/git/graphviz`, `~/git/plantuml` or `~/git/plantuml-stdlib`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A separate mechanism found on the way (azure `*-azure-iot`, the PUML channel's skipped `_x_` folders, D6): measure
  it, file or comment per the filing rules, continue.

## Push-forward (decide, journal, continue)

- Placement of new helpers to stay under the 500-line / 30-NLOC hook limits (e.g. a new
  `src/core/stdlib-json-prefetch.ts` rather than growing `include-prefetch-walk.ts`, 422 lines).
- Extra authored edge rows (a `>x>`-form alias, a JSON file in `_examples_`), each with its jar answer.
- Raising a new test file's timeout with `CI_RENDER_BUDGET_MS` (`tests/helpers/ci-test-budgets.ts`) for the two
  112083 px listsprite rows.

## Blast radius

- **Data model:** `BundleData.json?` (new optional channel), `StdlibRemoteManifest.json?`; generated package modules
  carry `json` only for bundles that have JSON (today `awslib14`, remote-only in `stdlib-aws`). D1, D5.
- **API:** optional `getJsonResource?` on `IncludeStore` and `StdlibStore` (D3). Additive; no existing caller changes.
- **Behaviour:** `%load_json('<b/x.json>')` now loads stdlib JSON; a bundle-with-JSON + missing key now draws an error
  page where it drew a diagram with `{}` (the jar crashes, D2).
- **Dependencies:** none new.

| File | Action | Task |
|---|---|---|
| `src/core/tim/StdlibStore.ts` | Modify: `BundleData.json?`, `StdlibStore.getJsonResource?`, lookup, `withStdlib` forward | T1 |
| `src/core/tim/IncludeStore.ts` | Modify: declare optional `getJsonResource?` | T1 |
| `src/core/preprocessor.ts` | Modify: env `getStdlibJsonResource` reads the include store | T1 |
| `src/core/tim/builtin/TimEnvironment.ts`, `LoadJson.ts` | Modify: JSDoc only, unless T1 finds otherwise | T1 |
| `scripts/build-stdlib-packages/read-bundle.ts` | Modify: `readBundleJson`, `isSkippedFolder`; fix the wrong JSDoc | T2 |
| `scripts/stdlib-assets-store.ts` | Modify: read the JSON channel; export the bundle list for a test registry | T2 |
| `tests/fixtures/stdlib-json/` | Create: 22 upstream rows + authored edge rows, jar SVGs | T2 |
| `tests/unit/core/tim/stdlib-json-*.test.ts` | Create | T1, T2, T3 |
| `src/core/backed-include-store.ts`, `include-prefetch-walk.ts`, `include-targets.ts`, `stdlib-content.ts` | Modify | T3 |
| `src/core/tim/StdlibRemote.ts` | Modify: manifest `json?`, `asBundleData()` carries it | T3 |
| `scripts/build-stdlib-packages/emit-module.ts`, `emit-remote-manifest.ts` (+ `.d.ts` emitters) | Modify | T4 |
| `tests/unit/stdlib-packages.test.ts` | Modify: JSON round-trip | T4 |
| `DIVERGENCES.md`, `docs/catalog.md`, `planning/next-missions.md` | Modify | T5 |

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief | [x] |
| [batch-1](batch-1/overview.md) | T1 sync lookup + seam, T2 assets channel + sync rows | [x] |
| [batch-2](batch-2/overview.md) | T3 async path, T4 published packages | [x] |
| [batch-exit](batch-exit/overview.md) | T5 docs, follow-ups, close-out | [x] |
| [batch-squash](batch-squash/overview.md) | T6 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md) ·
`.claude/settings.autonomous.json` (shared by queue missions; unchanged by this brief)

## Summary (2026-12-15)

**Tasks:** T0-T5 done (T6 squash follows). Per-task commits: T0 `9baff5070`, T1 `41fe433b8`, T2 `9bf079078`,
T3 `28fa797f0`, T4 `9a6601d46`, T5 close-out. Tagged `stdlib-json-channel/pre-squash` before the squash.

**Outcome.**
- 22 upstream rows: 0 diffs under `renderSync` and under `render()` + eager `includeStore`. Under `render()` +
  `stdlibRegistry` alone they are **blocked by #374** (needs ruling; queue:held, Blocked by #373): the JSON-driven
  `all.puml` files issue computed `!include <bundle/$x>` targets that the text-scan prefetch cannot discover.
- 16 edge rows agree with the jar: 12 at 0 diffs, and 4 crash rows draw our error page where the jar crashes.
- Probe 43 rows: 37 at 0 (22 fixed + 15 kept). azure-iot stays at 12 ×2 and material fills at 4/3 ×2. No conformant
  row lost.
- `@knowvah/plantuml-stdlib-aws` `awslib14.remote.js` carries `all.json` inline. Every other generated module is
  byte-identical.
- `dist/plantuml-engine.d.ts`: four added optional members, plus JSDoc text.

**Decisions:** D1-D5 implemented as written. D6 items filed. Non-trivial calls are in journal rows 2, 3, 5, 6 and 7:
the `withThemes` forward, `LARGE_GOLDEN_BUDGET_MS`, keeping the 13 MB listsprite oracles, `emitJsonMember` shared,
and the registry rows as `it.todo`. None contradicts D1-D6.

**Follow-ups filed:** #374 (registry + computed stdlib include, needs ruling), #375 (PUML channel ignores skipped
`_x_` folders), #376 (`%get_all_stdlib`/`%get_stdlib` seam unwired, jar 36 vs ours 0), #377 (archimate stereotype
icon, the azure-iot 12 diffs). #252 was checked and does not cover azure-iot's diffs. #373 got a comment linking #374.
