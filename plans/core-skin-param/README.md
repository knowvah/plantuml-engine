# core-skin-param (csp)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #350. Planned unattended on 2026-12-23 at `feature/parity-queue` `0bbfb866a`.

## Objective

Upstream has one `skin/SkinParam.java`. Thirteen of our engines each carry a copy of it: activity-legacy, board, chart,
cheneer, ebnf, files, gantt, mindmap, nwdiag, packetdiag, timing, wbs, wire. Every copy wraps its creole atom ops in a
private `lazyAtomOps` that forgets `isDrawable`, so a line holding only an unknown sprite has no height where the jar
keeps a blank line. By the end:

- all thirteen, and regex and listsprite, use one core class, `src/core/skin/SkinParam.ts`;
- one exported `lazyAtomOps` in core forwards all four members;
- every probe of the symptom matches the jar, and no conformant row is lost in any engine.

## Starting state, measured 2026-12-23 on `0bbfb866a`

| What | Today |
|---|---|
| Copies | 13 engine classes of 288 to 384 lines. regex and `src/core/klimt/sprite/listsprite-skin-param.ts` re-export ebnf's. `CucaSkinParam.ts` (431 lines) serves state, and class and description through subclasses. |
| Symptom probes, diffs | mindmap 15, wbs 7, timing 32, nwdiag 7, activity-legacy 27, cheneer 8 (the issue's six); chart 12, packetdiag 10, ebnf 22, files 8, board 1. gantt, wire and regex are already 0. |
| Other probes the copies fail | `skinparam guillemet`: 11 engines, 5 to 29 diffs. `hyperlinkUnderline false`: ebnf 1, timing 1. |
| The prototype (all engines on the core class) | Every probe above went to 0, and 7,771 inputs over 18 plugin types rendered byte-identical. `guillemet-regex` keeps 4 diffs: a title mechanism, out of scope (D9). |
| Survey, conformant / diverged / structural-match | activity 863/14/1, board 4, chart 29, ebnf 44, files 9, gantt 265, mindmap 140/2, network 3, packet 6, regex 46, timing 145, wbs 204, wire 18, unknown 986/56/6, class 873/0/1, state 297/2, object 81, component 272/4, usecase 94 |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and it is already checked out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt, and
  tags `core-skin-param/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build && npm run test:e2e
npm run format:check
```

- A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines, or a function over 30 NLOC / CCN 10 / 5 params.

## Measurement commands

Type every command literally, from the repo root.

- **Java at the pin** (D8): `git -C ~/git/knowvah/plantuml show 1b659af4e:src/main/java/net/sourceforge/plantuml/<path>`.
- **Snapshot** (about a minute), `capture` once in T1, `compare` after each task:
  ```sh
  T=plans/core-skin-param/measurements/skin-snapshot.mts
  for i in 0 1 2 3 4 5 6 7; do npx tsx $T compare /tmp/csp-base --shard $i/8 > /tmp/csp-cmp.$i 2>&1 & done; wait
  grep -h '^DIFF\|^NEW\|^UNROUTED\|^ROUTE-THROW\|^COUNT' /tmp/csp-cmp.?
  ```
  `DIFF` is a changed output with its distance from the jar before and after; `AWAY` marks one that moved further.
  `ROUTE-THROW` lists the crash fixtures of other engines; an input of the capture that stops routing is `UNROUTED`.
  `COUNT` must total the inputs of the capture. If `/tmp/csp-base` is gone, recapture, with nothing uncommitted in `src/`:
  `git restore --source=0bbfb866a --staged --worktree src`, capture, then
  `git restore --source=HEAD --staged --worktree src`. (`git checkout HEAD -- src` would leave the deleted copies staged.)
- **Every engine, at the exit:** `npm run svg:survey` (about 16 minutes: background, wait on its log), then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs 0bbfb866a` (exit 1 = a loss).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, or a snapshot diff is `AWAY`, and you cannot
   state its mechanism with upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D9. Amend `decisions.md` with the date, then halt. (D3's subclass case is not one.)
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository.
7. A row would need a new `DIVERGENCES.md` entry, or a signed row in `oracle/accepted-divergences.json`.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository.
- A test that asserts an `unported:` throw or another old answer. Rewrite it to the Java's value.
- A residual with a separable mechanism. File it (`queue:ready` + `parity`) with the measurement and `file:line`.

## Push-forward (decide, journal, continue)

- Split a task per engine when a snapshot diff is hard to place, with one commit per green step.
- Author extra probes under `tests/fixtures/core-skin-param/` for a member you move, each with its oracle.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: snapshot, gate](batch-1/overview.md) | T1 | [x] |
| [2: the core class](batch-2/overview.md) | T2-T4 | [x] |
| [3: engines, first half](batch-3/overview.md) | T5-T7 | [x] |
| [4: engines, second half](batch-4/overview.md) | T8-T10 | [x] |
| [5: fitness, clean-up](batch-5/overview.md) | T11 | [x] |
| [exit](batch-exit/overview.md) | T12 | [x] |
| [squash](batch-squash/overview.md) | T13 | [x] |

## Done when (from #350)

- [x] The issue's six probes, and chart, packetdiag, ebnf, files and board, are in the gate's `ZERO`.
- [x] No engine has its own `lazyAtomOps`, and none of the thirteen declares a `SkinParam` class. A test says so.
- [x] 0 conformant rows lost in every engine against `0bbfb866a`. `dist/*.d.ts` is unchanged.
- [x] The README gates pass.

## Pre-flight (planning, 2026-12-23, base `0bbfb866a`)

- [x] `npm test` green: 2633 test files passed, 1 skipped; 59513 tests passed, 4 expected-fail, 7 skipped, 28 todo;
      coverage 97.5 / 93.73 / 97.95 / 98.41.
- [x] `npm run typecheck`, `npm run lint`, `npm run build` and `npm run test:e2e` exit 0. `format:check` (whole tree)
      was not run; T0 runs it.
- [x] `feature/parity-queue` is checked out and contains `origin/main`; the brief creates no other branch.
- [x] Working tree clean apart from this brief and `.plan-mission-progress.md` (deleted at hand-off).
- [x] No Irreversible change: nothing to acknowledge.
- [x] `skin-snapshot.mts` runs: capture and compare over 7,771 inputs, in 8 shards.
- [x] Every Modify and Read path named in the brief exists; every other path is a file the mission creates.
- [x] Every task spec carries an observability line and a rollback classification.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] `prettier --check plans/core-skin-param` passes.

## Documents

- [decisions.md](decisions.md): D1 to D9, operational readiness.
- [members.md](members.md): every difference between the copies, with the Java line, and the traps.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/component-map.md](diagrams/component-map.md), [diagrams/data-flow.md](diagrams/data-flow.md).
- `measurements/`: `skin-snapshot.mts`, and `probes/` (70 `.puml`, each with its jar `.svg`), which T1 moves.

## Mission summary (2026-12-23)

**Outcome.** One `SkinParam`, `src/core/skin/SkinParam.ts` (470 lines), serves sixteen engines: the thirteen, regex and
listsprite, and state; class and description extend it. Fifteen files are gone and `src/` is 4,010 lines smaller. All 24
probes the mission set out to fix match the jar, and no other input of the 7,841 moved.

| Check | Result |
|---|---|
| Authored gate | 72 rows at 0, three of them from the review; `guillemet-regex` open at 4 (#413) |
| Snapshot, against the base | 24 changed, all to 0; 0 away |
| Survey, every engine | 0 lost, 0 timeouts; every total as in the starting state |
| `dist/*.d.ts`, dependencies, `DIVERGENCES.md` | unchanged |

**Tasks:** 14 planned; T0 to T12 done, and T13 is the squash itself. Pre-squash commits: T0 `19b6d0468`, T1 `7237e5ea1`, T2 `d77b27b7a`, T3 `48eedcfeb`,
T4 `28ded9a29`, T5 `78e3da7fb`, T6 `44ac5b83c` with its fix `6561cb0c0`, T7 `241d5ad1e`, T8 `a7982651b`, T9 `af004bc20`,
T10 `e7cdd2ba3`, T11 `7f7fa8c49`.

**For review:**
- **#412 needs a ruling.** Without emoji artwork files draws nothing for its icons, and every other engine draws the
  platform glyph. Nine pins of the extensions ratchet hold files' answer, so it stays, in `parser.ts#withoutPlatformGlyph`.
- **Three engines changed without an asset store.** board, legacy activity and packetdiag now draw the platform glyph of an
  emoji, as mindmap, wbs and timing do (D7).
- **The parser cache key** compares every field upstream's `FontConfiguration#equals` does, except `tabSize`, which the
  port's interface does not have. `SkinParamFresh` still has the shorter key (D9).
- **How the gates ran.** The machine was shared, at a load of 100 to 340. vitest ran with a 60 s limit per test on the command
  line, and from batch 4 as six merged shards. Batch 3 has no single green vitest run: two listsprite rows ran past their
  budget and passed alone.

**After the review (2026-12-23).** The review found one regression and two weaknesses, all fixed in the same commit:
- `skinparam hyperlinkUnderline false` with underlined text ended in an error page in ebnf notes and in timing. Three
  callers handed the skin param's `null` to a font built from a style, where the Java reads the style's stroke (D5).
- files lost a tinted emoji that has no artwork. Only the untinted glyph is hidden now (#412).
- The sheet cache could take two labels for one: `a`, `b` on two lines, and `a s:b` on one.

**Follow-ups:** #412 (`needs-ruling`), #413 (chrome text does not read the skin param, `queue:ready`).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief. It is deliberately not
regenerated: the SessionStart hook compares it with the live `.claude/settings.json`.
