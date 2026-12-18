# legacy-activity-hidden-extent (lahe)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #276, from #204's planning probe. Planned unattended on 2026-12-17 at `feature/parity-queue`
`dff23c760`.

## Objective

#276: in legacy activity, a hidden entity dropped out of the document size (`hnh-lap-hide-host`: our height 112, the
jar's 184). **The mechanism is already fixed on main.** #334 (`deb720dba`, in `51ada6650`'s lineage, an ancestor of
`main`) made core `SvekResult`'s ink walk draw hidden nodes and lines whole. `SvekResult#drawAll(ug, respectHidden)`
(`src/core/svek/SvekResult.ts:201-222`) passes `respectHidden` true for the render and false for the walk.
`drawEdges` (`src/core/svek/svek-result-edges.ts:96-109`) does the same for lines. This mirrors upstream:
- `SvekResult#drawU` applies `UHidden.HIDDEN` to a hidden node and edge (`svek/SvekResult.java:84,97`).
- `LimitFinder#apply` accepts `UHidden` and still measures (`klimt/drawing/LimitFinder.java:79`).

`hnh-lap-hide-host` is already a ZERO row in `hidden-note-host.authored.test.ts` and passes on `dff23c760`.

This mission pins the fix across the legacy-activity shapes a hidden entity can take, so that a later re-mirror of the
svek driver cannot silently drop a hidden extent again. It writes no `src/`.

**Done when**
- [x] The 8 rows in `measurements/probes/` are in `tests/fixtures/hidden-note-host/`, each with its jar `.svg`, and are
      ZERO rows in `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts`.
- [x] All gates are green, and `src/` is untouched.
- [x] The issue carries a comment with the evidence. `Refs: #276`: the issue closes when the branch merges.

## Starting state, measured 2026-12-17

| Row | `dff23c760` (HEAD) | `deb720dba^` (pre-fix) | Shape |
|---|---|---|---|
| `hnh-lap-hide-host` (existing ZERO) | 0 | 4 (`@height` 112 vs 184) | hidden tail entity with a note |
| `hnh-lap-hide-two` | 0 | 14 (`@height` 112 vs 256) | two hidden tail entities |
| `hnh-lap-hide-branch` | 0 | 41 (width 80 vs 97) | hidden branch target of an `if` |
| `hnh-lap-hide-right` | 0 | 2 (width 50 vs 97) | hidden target of a `-right->` link |
| `hnh-lap-hide-partition` | 0 | 2 (`@height` 234 vs 289) | hidden entity after a partition |
| `hnh-lap-hide-bar` | 0 | 2 (width 105 vs 110) | hidden branch of a sync bar |
| `hnh-lap-hide-start` | 0 | 2 (width 49 vs 50) | hidden first entity |
| `hnh-lap-hide-mid` | 0 | 0 (control: interior node) | hidden middle of a chain |
| `hnh-lap-hidden-link` | 0 | 0 (control) | a `-[hidden]->` link |
| `hnh-lap-hide-branch-note` (push-forward) | 0 | 41 (width 80 vs 275) | hidden branch target carrying a note |
| `hnh-lap-hide-wide-alias` (push-forward) | 0 | 16 (`@height` 112 vs 184) | hidden aliased tail with a wide label |
| `hnh-lap-hide-in-partition` (push-forward) | 0 | 0 (control) | hidden tail inside a partition |

The pre-fix column was measured with ELK off, because that commit's tree still imports `elkjs`, which `node_modules`
no longer has. It proves that 6 of the 8 brief rows, and 2 of the 3 push-forward rows, would have caught #276. The
push-forward rows were measured at the 2026-12-17 review, the same way. To reproduce, from the repo root:

```sh
rm -rf /tmp/lahe-prefix /tmp/lahe-prefix-rows && mkdir -p /tmp/lahe-prefix /tmp/lahe-prefix-rows
git archive deb720dba^ | tar -x -C /tmp/lahe-prefix
ln -s "$PWD/node_modules" /tmp/lahe-prefix/node_modules
cp tests/fixtures/hidden-note-host/hnh-lap-* /tmp/lahe-prefix-rows/
# measure.mts with ELK off: drop loadElk, the elk option, and the ../../../ prefix
sed -e 's#^const elk = await loadElk();##' -e 's#^        elk,$##' \
    -e 's#combineAssetStores, loadElk, renderSync#combineAssetStores, renderSync#' -e "s#'../../../#'./#g" \
    plans/legacy-activity-hidden-extent/measurements/measure.mts > /tmp/lahe-prefix/measure-prefix.mts
(cd /tmp/lahe-prefix && npx tsx measure-prefix.mts /tmp/lahe-prefix-rows)
```

`measurements/error-pages/` holds 4 probes on which the jar draws an error page, `Syntax Error?` at the line given:

| Probe | Shape | Jar error line |
|---|---|---|
| `lap-remove-tail` | `remove B` on a tail entity | 4 (`remove B`) |
| `lap-hide-end-pred` (push-forward) | `hide "quoted label"` on the entity before `(*)` | 5 (the `hide`) |
| `lap-hide-wide` | `hide "quoted label"` on a branch target | 5 (the `hide`) |
| `lap-hide-unlinked` | a lone `"Z"`, then `hide @unlinked` | 3 (the lone `"Z"`) |

We draw the same error line and message. The 6 or 7 `compareSvg` diffs on each are the two accepted error-page
divergences (`docs/svg-conformance.md`, "Error pages"; DIVERGENCES.md): the version header (its text, its
`textLength`, and the document width it sets) and the source name (we print `string`, the jar the file name). They
are evidence, not rows ([D2](decisions.md)), so no test guards them. Re-measure with
`npx tsx plans/legacy-activity-hidden-extent/measurements/measure.mts plans/legacy-activity-hidden-extent/measurements/error-pages`.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `legacy-activity-hidden-extent/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.

## Measurement commands

Type every command literally, from the repo root.

- **Rows:** `npx tsx plans/legacy-activity-hidden-extent/measurements/measure.mts <dir>`. It prints one line per
  `.puml`/`.svg` pair, then `rows N zero Z open O throw T`.
- **Gate:** `npx vitest run tests/oracle/svg-conformance/hidden-note-host.authored.test.ts --coverage.enabled=false`.
  It collects 60 tests on the base, and T1 makes it 68.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`.

## Stop conditions (halt, journal, report)

1. A probe in `measurements/probes/` is not at 0 diffs and 0 comment mismatches on the executor's base. The fix
   regressed, or a later commit moved it. Journal the row and its first diff, then halt: the mission's premise is gone.
2. A freshly rendered jar `.svg` differs from the one in `measurements/probes/`, other than in its `$version$` header.
   That means the oracle pin moved.

After T1, `tests/fixtures/hidden-note-host/hnh-lap-*` is the source of truth. `measurements/probes/` keeps a
byte-identical copy of the 8 brief rows as the planning record. The 3 push-forward rows have no probe copy (they were
authored in `/tmp/lahe-extra`), so only the gate and the fixtures directory measure them.
3. The same gate fails on 2 consecutive fix attempts.
4. Any change under `src/` would be needed ([D3](decisions.md)), or a finding contradicts D1 to D3. Amend
   `decisions.md` with the date, then halt.
5. A write would be needed to `@knowvah/dot-engine`, `~/git/graphviz` or `~/git/knowvah/plantuml`.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why.
- A separate mechanism found on the way. Measure it, file a `queue:ready` issue with the measurement and `file:line`
  per the filing rules (`.claude/issue-queue-custom/README.md`, "Filing rules"), and continue.

## Push-forward (decide, journal, continue)

- Authoring extra legacy-activity hidden rows, each with its jar oracle. Examples: a hidden `(*)` end target, a hidden
  entity inside a partition, `hide` of a note-bearing branch target. A row joins ZERO only at 0 diffs and 0 comment
  mismatches. Otherwise measure it, journal it and file it per the filing rules. Do not add it as an OPEN row
  without an issue number.
- Rewording the gate's header comment so it says the gate also holds hidden-entity extent rows (#276).

## Blast radius

- **Data model / API / dependencies:** none. Test fixtures and one test file only, and `dist/*.d.ts` cannot move.
- **Behaviour:** none. Every row already renders at 0 on the base.

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief, re-measure the base | [x] |
| [batch-1](batch-1/overview.md) | T1 pin 8 legacy-activity hidden-extent rows | [x] |
| [batch-exit](batch-exit/overview.md) | T2 issue comment, notes, summary | [x] |
| [batch-squash](batch-squash/overview.md) | T3 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-17)

- **Tasks:** T0, T1, T2 done; T3 (squash) follows. 4 of 4 planned.
- **Rows added:** the 8 brief rows plus 3 push-forward rows (`hnh-lap-hide-in-partition`, `hnh-lap-hide-branch-note`,
  `hnh-lap-hide-wide-alias`), all ZERO. The hnh gate collects 71 (60 on the base). A 4th push-forward probe is a jar
  error page that we match (`measurements/error-pages/lap-hide-end-pred.*`), kept as evidence per D2.
- **Gates:** green at batch 0 and batch 1 (test, typecheck, lint, build, format:check). `src/` untouched.
- **Decisions:** 15 journal rows (row 15 is the code review), none flagged for review. D1 to D3 held.
- **Follow-ons:** none filed. One note: the hnh gate's older comments cite `CucaDiagram.java` lines from before an
  upstream move (`.agent-notes/lahe-T1-stale-cucadiagram-citations.md`).
