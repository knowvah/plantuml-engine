# Task contract

Every task follows these steps. A task file adds only what is specific to it.

1. **Read the Java first.** Open the whole file for each query site the task moves
   ([decisions.md](decisions.md#upstream-query-sites)), and quote `file:line` before you write code or explain a difference.
2. **Check before you build.** Read the core port you are about to call (`src/core/style/`, `src/core/svek/`,
   `src/core/abel/`), and `docs/catalog.md`. Read the precedent for the same element in
   `src/diagrams/{description,state}/`. Read the notes that match `ls .agent-notes | grep -iE "ssq|dsq|cmc"`. Read the doc
   comment of the helper you replace: it often names the corpus row that proved it, so add that row to your probes.
3. **Red.** Add a failing test that asserts exact values: a merged `value(PName)`, an SVG attribute, a gate row's count.
4. **Green.** Read the style through the core query. Never fit a value. Keep upstream names, with a JSDoc `@see` to
   `file:line`. Apply D4's caller helper at every read you move. Delete a helper that only re-derives a style.
5. **Measure, alone:** the task's tests, the snapshot, then `npx vitest run tests/oracle/svg-conformance` whole. When a
   core file moved, also `npx vitest run tests/unit/core tests/unit/description tests/unit/state`.
6. **Pin.** Move finished rows of the authored gate to `ZERO`, and lower each `OPEN` count with a reason true today.
7. **Commit** in Conventional Commits: lines of 80 or less, scope `class` (or `core`), footer `Refs: #308`, and the
   harness's `Co-Authored-By` trailer.
8. **Note** anything unexpected in `.agent-notes/csq-<task>.md`, using the template in `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A, no new observable operations. Rollback: Reversible, revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent in the foreground, given this file, `decisions.md` and the
  task file. One writer at a time. Re-measure what a subagent claims.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Measurement commands

Run them from the repository root; never `cd` below it. Run each producer alone.

```sh
M=plans/class-style-queries/measurements
npx tsx $M/svg-snapshot.mts capture /tmp/csq-svg-base   # T1 only
npx tsx $M/svg-snapshot.mts compare /tmp/csq-svg-base   # after every task from T2; exit 1 on any difference
npx tsx $M/toward-jar.mts /tmp/csq-svg-base             # exit 1 when a row moved away from the jar
npx tsx $M/measure.mts tests/fixtures/class-style       # the authored rows
CSQ_ENGINES=state npx tsx $M/svg-snapshot.mts compare /tmp/csq-svg-state   # T14, and any shared core change
scripts/oracle-render.sh <absolute-out-dir> <puml...>   # jar oracles; delete the svek-*.dot files it leaves
```

- The snapshot runs 4 processes (`CSQ_SHARDS`). dot-engine's "triangulation failed" lines on stderr are normal.
- If `/tmp/csq-svg-base` is lost: with a clean tree, `git checkout <T1 sha> -- src`, capture, `git checkout HEAD -- src`.

## Quality gates

```sh
uptime   # above ~10, wait: vitest's 5 s timeouts then fail with no real difference
npm test -- --maxWorkers=4
npm run typecheck && npm run lint && npm run build && npm run format:check
```

- `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0, so read the count.
- After every build, `cmp` each `dist/*.d.ts` with `/tmp/csq-base-dts/` (T0).
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate runs.
- The complexity hook blocks files over 500 lines and functions over 30 NLOC, CCN 10 or 5 parameters. `renderer-edge.ts`
  (503 lines), `class-visibility-icon.ts` (492), `class-layout-edge-labels.ts` (489) and `Cluster.ts` (480) are at the
  limit: remove code there before adding any, or add a new module.
- A new export needs `npm run catalog`. A cuca fork that leaves needs `npx tsx scripts/update-cuca-fork-pin.ts` in the
  same commit, and that diff may only remove entries.

## Batch close

1. Run the quality gates and the d.ts `cmp`.
2. From batch 3 on, run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`. It must show 0 lost in every engine. At
   a load above about 20, set `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4`. Batches 1 and 2 skip the survey
   when the snapshot is at 0 or every difference is explained; journal that.
3. List each census attribute that moved away from the jar
   (`.claude/memory/census-away-from-jar-catches-hidden-regressions.md`).
4. Journal the theme-read count (697 at planning). It may rise where the caller tier adds reads:
   `grep -c "theme\.\|_BUCKET\|ByStereo" src/diagrams/class/*.ts | awk -F: '{s+=$2} END {print s}'`
5. Run `npm run catalog` and `npm run parity:dashboard`, and commit what changed. If only `generatedAt` moved, restore it.
6. Tick the overview and the README, journal the counts and the close sha, and commit.
