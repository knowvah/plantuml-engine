# style-index-engine (sie)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #222 (umbrella, layer 3 of 8: styles). Planned unattended on 2026-11-26 at
`feature/parity-queue` `f3bdbbff3`. This is **step 1** of the umbrella (D1): the core engine. The per-engine moves
(state, then description, then class) are later missions that this one files at exit.

## Objective

Upstream replaced the style engine the port mirrors. Port the replacement into `src/core/style/` faithfully and move
every caller onto it, so the old engine is gone:

- `c9d62097ff5` trie engine: `StyleIndex`, `StyleAtomTrie`, `StyleAtom`, `AtomArray`, `LevelConstraint`,
  `StyleQuery`, `LegacyStyleFlattener`, and the `style/parser/Raw*` parser (`RawStyleParser`, `RawStyleSheet`,
  `RawStyleRule`, `RawSelector`, `MergedStyleNode`, `PrioritizedValue`, `StyleParsingException`). `Style`,
  `StyleBuilder`, `StyleLoader` and the `value/` classes are rewritten. `StyleStorage`, `StyleSignature`,
  `StyleSignatureBasic`, `StyleKey`, and the old `parser/StyleParser`, `Context`, `CssVariables` are removed.
- `8a92b93099e` centralises selectors in `StyleQueries` (170 constants, used by 134 upstream files).
- `96380842043` (#2997): `Shadowing true|false|yes|no` in `<style>`, non-numeric values become `NaN`, and every style
  error reports its own line.
- `stereo/Stereogroup.java` (215 lines): several `<<…>>` groups and inner `<<Prop:value;…>>` lists, applied through
  `Colors.applyStyle`. Ported into core here; activity is wired to it (members #221, #245). State's use is step 2.

All of upstream's `style/` is at `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/style/` (6,197 lines;
HEAD `022c54453` = master `b066ee08c` + the oracle seam, no `style/` change since `a720bdd`).

## Starting state, measured 2026-11-26 on `f3bdbbff3`

| What | Today |
|---|---|
| Port engine | `StyleStorage.ts` (legacy-then-plain `LinkedHashMap`s), `StyleSignatureBasic.ts`, `parser/StyleParser.ts` + `Context.ts` + `CssVariables.ts` (the 97a5992 engine). `Specificity.ts`, SName `pie`/`radar`/`digital` and the unclosed-`<style>` refusal are already ported. |
| Callers | 431 `StyleSignatureBasic.*` calls in ~200 `src/` files (core/svek 20, gantt 13, core/style 14, class 10, activity-legacy 9, activity 8, …; ~55 flat `src/core/*.ts`), 87 `src/` files call `getSignature()`, 54 test files import the old engine. `StyleQueries` 0, `StyleIndex` 0. |
| Storage fixtures | `tests/unit/core/style/fixtures/{plantuml-skin,style-parser}-storage.json`, `mindmap-idea-styles.json`, dumped by `fixtures/probe/run.sh new` from the stock 97a5992 jar plus the newer skin and SName, hand-adjusted for `pie`/`radar`. |
| `cov-err-style` (chart, packet) | jar: `Error in style definition: Unexpected character '{'`, `[From cov-err-style.puml (line 3) ]`; port: the old parser's message. |
| `#2997` | 24 `vega/nonreg/group2997/*.puml` upstream (23 mindmap, 1 uml), none in the port. |
| `#221`/`#245` | `tests/fixtures/style-specificity/inline-semicolon-property-list.puml` is `it.fails` in `tests/unit/core/style/style-specificity-fixtures.test.ts:62`; `dispatch-stereogroup.ts:70-74` documents the inner list as unported. |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `style-index-engine/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Porting a class into core (`StyleQueries`, `Stereogroup`, …) can expose engine forks: regenerate
  `tests/architecture/cuca-fork-pin.json` with `npx tsx scripts/update-cuca-fork-pin.ts` and journal it.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params. `RawStyleParser`
  (458 Java lines) and `StyleQueries` (380) need splitting into upstream-named modules plus helpers from the start
  (decisions D3). `FromSkinparamToStyle.ts` is already 501 lines: move a helper out before you touch it.
- `npm run svg:survey` takes about 16 minutes at normal load. Run it in the background and wait on a marker in its log.
  At load above ~20 it times out whole worker blocks: rerun with `SVG_PARITY_TIMEOUT_MS=240000
  SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Authored rows:** `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/style-2997 /tmp/sie.json`
  (same for `tests/fixtures/stereogroup`).
- **Gates:** `npx vitest run tests/oracle/svg-conformance/style-2997.authored.test.ts
  tests/oracle/svg-conformance/stereogroup.authored.test.ts`; read the count.
- **Storage dumps:** `python3 -I tests/unit/core/style/fixtures/probe/regen-fixtures.py . /tmp/sie-dumps` (it runs
  `probe/run.sh`, which T7 rewrites to dump the oracle jar's `StyleIndex`). Call it through `python3`: the autonomous
  settings allow `python3 *`, not a top-level `bash` or `java`.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   `file:line` in upstream's new engine.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6, for example: `StyleIndex` and the old `StyleStorage` disagree on a merged value for
   a reason that is not in upstream's own code. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change beyond T6a's cut (decisions.md "Ruling 2026-11-28"), or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A unit test that asserts the old engine's answer where upstream's new engine differs. Rewrite it to the new answer,
  quote the upstream line, and journal each one.
- A row that moves **toward** the jar. Pin it, and journal which member issue it belongs to.
- A residual with a separable mechanism: file a `queue:ready` + `parity` issue (or `queue:held` + `Blocked by #222.`
  when its mechanism is this umbrella's), with the measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Port an upstream unit test (`src/test/java/net/sourceforge/plantuml/style/**`) next to the class it tests.
- Author extra `<style>` probes for a branch you touch (each with its oracle from `scripts/oracle-render.sh`); each
  joins the gate.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** none public. `Style.getSignature()` becomes `getQuery()`; every internal caller moves.
  `dist/*.d.ts` changes once, in T6a: the activity style resolvers leave the public `Theme`, and with them the
  style classes they pulled into the d.ts. After that it must not move (T6a snapshot, exit check).
- **Dependencies:** nothing new.
- **Behaviour:** the merge winner is upstream's (`StyleIndex` load order, `DarkString#mergeWith` priority) instead of
  the old legacy-then-plain scan; style errors carry upstream's messages and lines; `Shadowing true|false` works in
  `<style>`; activity applies inner stereogroup lists. Everything else must stay byte-identical, guarded by the
  survey, the goldens and verdict-diff.

| File | Action | Task |
|---|---|---|
| `src/core/style/{AtomArray,StyleAtom,LevelConstraint}.ts` | Create | T1 |
| `src/core/style/{StyleAtomTrie,StyleQuery}.ts` | Create | T2 |
| `src/core/style/StyleQueries*.ts` | Create | T3 |
| `src/core/style/parser/{PrioritizedValue,RawSelector,RawStyleRule,RawStyleSheet,StyleParsingException}.ts` | Create | T4 |
| `src/core/style/parser/{RawStyleParser,MergedStyleNode}.ts` (+ helpers) | Create | T5 |
| `src/core/style/{LegacyStyleFlattener,StyleIndex}.ts` | Create | T6 |
| `tests/unit/core/style/fixtures/**` (probe, dumps, regen script) | Modify | T7 |
| `src/core/style/{Style,StyleBuilder,StyleLoader,Value*,DarkString}.ts`, `StyleSignatureBasic.ts` (adapter) | Modify | T8 |
| ~200 `src/` callers, by area | Modify | T9-T12 |
| `src/core/style/{StyleSignature,StyleSignatureBasic,StyleStorage,StyleKey}.ts`, `parser/{StyleParser,Context,CssVariables}.ts` | Delete | T13 |
| `tests/architecture/style-engine.test.ts` | Create | T13 |
| `tests/fixtures/style-2997/*`, `tests/oracle/svg-conformance/style-2997.authored.test.ts` | Create | T14 |
| `src/core/style-command.ts`, `src/core/command/CommandExecutionResult.ts` | Modify | T15 |
| `src/core/style/Style.ts`, `ValueImpl.ts` (Shadowing, NaN) | Modify | T16 |
| `src/core/stereo/Stereogroup.ts`, `src/core/abel/Colors.ts` (`applyStyle`) | Create / Modify | T17 |
| `src/diagrams/activity/dispatch-stereogroup.ts` and callers, `tests/fixtures/stereogroup/*` | Modify / Create | T18 |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | batch closes |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: new engine classes, unused](batch-1/overview.md) | T1-T6 | [x] |
| [2: dumps, switch](batch-2/overview.md) | T7, T8 | [x] |
| [3: callers, delete the old engine](batch-3/overview.md) | T9-T13 | [x] |
| [4: #2997 errors and Shadowing](batch-4/overview.md) | T14-T16 | [x] |
| [5: Stereogroup](batch-5/overview.md) | T17, T18 | [x] |
| [exit](batch-exit/overview.md) | T19 | [x] |
| [squash](batch-squash/overview.md) | T20 | [ ] |

## Done when (step 1 of #222)

- [x] Every class in the Objective exists under its upstream name in `src/core/style/` with a `@see`, and
      `tests/architecture/style-engine.test.ts` proves no `src/` or `tests/` file imports a removed class.
- [x] The three storage fixtures are dumped from the oracle jar's `StyleIndex`, with no hand edit, and the port's
      `StyleIndex` reproduces them.
- [x] `cov-err-style` (chart and packet) is conformant; every `group2997` fixture is `ZERO` or an error pair.
- [x] `inline-semicolon-property-list` (#221, #245) matches the jar; its `it.fails` is gone.
- [x] The upstream unit tests named in each task are ported and pass.
- [x] 0 conformant losses in every engine, base survey against final survey; `dist/*.d.ts` unchanged since T6a's snapshot.
- [x] The follow-on step issues are filed and #222 carries the status comment (T19).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

The rest of #222's done-when (per-element queries in class, description and state; members #292, #255, #261, #250,
#220, #258, #238, #244, #243; `BundledSkinTest`'s diagrams) belongs to steps 2-4 (D1).

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness, auto-confirmed decisions, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `python3`, `scripts/oracle-render.sh`, `git`, `gh`). It allows no top-level `java`, `javac` or
`bash`; the probe runs them as subprocesses of `python3`. It is deliberately not regenerated: the SessionStart hook
compares it with the live `.claude/settings.json`.

## Execution summary (2026-11-26): HALTED after T5

- **Done:** T0 (brief), T1 `AtomArray`/`StyleAtom`/`LevelConstraint`, T2 `StyleAtomTrie`/`StyleQuery`, T3 `StyleQueries`
  (170), T4 raw parser model, T5 `RawStyleParser`/`MergedStyleNode`. Upstream tests ported: `AtomArrayTest`,
  `StyleAtomTest`, `LevelConstraintTest`, the query half of `StyleSignatureStereotypeFanOutTest`, `MergedStyleNodeTest`,
  and the parser-level parts of `StyleLoaderParseStyleTextTest`. None of it is reachable yet.
- **Not done:** T6 to T20. Batch 1 is not closed (T6 is missing).
- **Why halted:** stop conditions 4 and 5. The engine switch has to change `Style`/`StyleBuilder`/
  `StyleSignatureBasic`, and the bundled `dist/plantuml-engine.d.ts` emits all three. See decisions.md "Amendment
  2026-11-26" and journal row 7. The maintainer needs to rule whether those non-exported declarations may change.
- **Ruled 2026-11-28:** cut the reference first (T6a), then switch. See decisions.md "Ruling 2026-11-28". Resume at
  T6a, then T6.
- **Decisions:** 8 journal rows. Flagged for review: row 3 (the trie returns walk order, not insertion order, which
  T2's acceptance wording got wrong) and row 7 (the halt).
- **Gates:** all green on the T5 tree (journal row 8).

## Mission summary (2026-11-28): DONE

- **Tasks:** T0-T19 complete (T6a by the 2026-11-28 ruling; T7+T8 one commit, journal row 13; T11 and T12 each as two subagent runs). T20 squashes.
- **Pre-squash commits (tag `style-index-engine/pre-squash`):** T0 `83cdaa69d`, T1 `a3499d9d9`, T2 `0a9c44fb1`, T3 `b4e136688`, T4 `84524a17d`, T5 `3db4d358d`, halt `0034d7c63`, ruling `499ac81f8`, T6a `c37dffa46`, T6 `da1df3b3b`, batch 1 `301a6ad40`, T7+T8 `14c67db16`, batch 2 `6b10cd8bd`, T9 `b866ce71b`, T10 `4363632d1`, T11a `5e059cdf3`, T11b `7641af795`, T12a `49691a868`, T12b `f4adbce77`, T13 `65edc579e`, T13 fix `7650fd7b0`, batch 3 `dc55d85dc`, T14 `577b64c6d`, T15 `20768efc0`, T16 `2d7e8a863`, batch 4 `db71f032c`, T17 `6896809b1`, T18 `ef5c3aa43`, T19 fixes `d63b2c019`, T19 close (this commit).
- **Gates (final tree):** `npm test` 2389 files (1 skipped) / 51711 passed / 5 expected fail / 7 skipped / 6 todo, coverage 97.00/92.60/97.51/98.04; typecheck, lint, format:check, build pass; `dist/*.d.ts` `cmp`-equal to the T6a snapshot. Survey at every batch close and after the T19 fixes: verdict-diff vs `f3bdbbff3` lost 0, no verdict moved.
- **Gates added:** `style-2997` 38/38 ZERO (14 before T15/T16), `stereogroup` 24 ZERO + 3 residual, `tests/architecture/style-engine.test.ts`.
- **Members:** #221 and #245 pass (commented); #292, #238, #244, #243 → step 2 #306; #250 → step 3 #307; #220, #258, #255, #261 → step 4 #308. #309 needs-ruling (`<<#automatic>>`).
- **Flagged for review:** journal row 16 (9 diagram-style-scope oracles re-rendered from the pinned jar), row 26 (6 files keep old-class names in d.ts-visible comments), row 35 (step issues filed `queue:held`, not `queue:ready`, by the execution prompt's umbrella rule), row 3 (trie walk order).
- **Follow-ups:** steps 2-4 (#306-#308); #309; packet `cov-err-style.svg` is still the pre-re-pin NPE page (row 29).
