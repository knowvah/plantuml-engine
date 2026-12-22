# Task contract

Every task follows these steps. A task file adds only what is specific to it.

1. **Read the Java first.** Open each file the task names and quote `file:line` before you write code or explain a difference.
2. **Check before you build.** Read `docs/catalog.md`, the module you are about to change, and the notes that match
   `ls .agent-notes | grep -iE "ssq|dsq|csq"`.
3. **Red.** Add a failing test that asserts exact values: a config line, an SVG attribute, a gate row's count.
4. **Green.** Never fit a value. Keep upstream names, with a JSDoc `@see` to `file:line`.
5. **Measure, alone:** the task's tests, `compare`, then the `equal` runs the task names.
6. **Pin.** Move finished rows of the authored gate to `ZERO`; each `OPEN` count has a reason that is true today.
7. **Commit** in Conventional Commits: lines of 80 or less, footer `Refs: #312`, and the harness's `Co-Authored-By` trailer.
8. **Note** anything unexpected in `.agent-notes/ctc-<task>.md`, using the template in `~/.claude/rules/memory.md`.

**Every task:**
- Observability: N/A, no new observable operations. Rollback: Reversible, revert the commit.
- Agent: the orchestrator, or one `typescript-pro` subagent in the foreground, given this file, `decisions.md`,
  `field-map.md` and the task file. One writer at a time. Re-measure what a subagent claims.
- Write-sets are plans. Change another file in this repository when the work needs it, and journal why.

## Measurement commands

Run them from the repository root; never `cd` below it. Run each one alone.

```sh
M=plans/caller-theme-config/measurements
npx tsx $M/theme-snapshot.mts capture /tmp/ctc-base          # T0 only
npx tsx $M/theme-snapshot.mts compare /tmp/ctc-base          # after every task; exit 1 on any difference
npx tsx $M/theme-snapshot.mts equal dark $M/dark.txt         # exit 1 on any difference
npx tsx $M/theme-snapshot.mts equal monochrome $M/monochrome.txt
npx tsx $M/theme-snapshot.mts equal sketchy $M/sketchy.txt
npx tsx $M/theme-snapshot.mts equal @$M/partial.json $M/partial.txt   # from T5
npx tsx $M/theme-snapshot.mts equal @$M/partial-elements.json $M/partial-elements.txt   # from T5
scripts/oracle-render.sh <absolute-out-dir> --theme sketchy <puml...>          # a named theme's jar oracle
scripts/oracle-render.sh <absolute-out-dir> -config <file> <puml...>           # written lines; delete the svek-*.dot files
```

- Measured on 2026-12-22 over 12,682 inputs: `compare` 37 s with `CTC_SHARDS=8`; two `equal` runs side by side with 4 each,
  79 s. Do not run them beside a gate.
- Self-check of `equal`: a file holding `{}` as the theme, against a one-line comment file, gives 12 differences. All have a
  `---` YAML header, which a written comment pushes off line 2 (D1): ten under `tests/fixtures/python/vega/`,
  `caller-theme/yaml_header` and `sequence/fonudu-70-coma124`. Any other document means the tool or the base changed.
  Journal rows 10 and 23 have other counts: the tool then compared the source two more error pages print, and no messages.
- `CTC_ONLY=<substring>` narrows the inputs while you work. A task is measured on all of them.
- An `equal` difference is explained only by D1 (an empty block, a YAML header), D7 (a nested `{{ }}`) or an unmapped field.
  Anything else is a defect. List the explained inputs in the journal.
- The expected line files are written by hand from [field-map.md](field-map.md), never from the code's own output.
- If `/tmp/ctc-base` is lost: with a clean tree, `git checkout <T0 sha> -- src`, capture, `git checkout HEAD -- src`.

## Quality gates

```sh
uptime   # above ~10, wait: vitest's 5 s timeouts then fail with no real difference
npm test -- --maxWorkers=4
npm run typecheck && npm run lint && npm run build && npm run format:check
```

- `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0, so read the count.
- After every build, `cmp` each `dist/*.d.ts` with `/tmp/ctc-base-dts/` (T0).
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate runs.
- The complexity hook blocks files over 500 lines and functions over 30 NLOC, CCN 10 or 5 parameters. `src/index.ts`,
  `theme.ts` and `style-element-scope.ts` (502) are at the limit: take code out before adding any.
- A new export needs `npm run catalog`. A cuca fork that leaves needs `npx tsx scripts/update-cuca-fork-pin.ts` in the same
  commit, and that diff may only remove entries.

## Batch close

1. Run the quality gates and the d.ts `cmp`.
2. From batch 2 on, run `npm run svg:survey` in the background, then
   `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>`: 0 lost in every engine. At a load above
   about 20, set `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4`. Batch 1 skips it when `compare` is at 0.
3. Run `npm run catalog` and `npm run parity:dashboard`, and commit what changed. If only `generatedAt` moved, restore it.
4. Tick the overview and the README, journal the counts and the close sha, and commit.
