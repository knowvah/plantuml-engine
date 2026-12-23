# Task contract

Every task follows these steps. A task file adds only what is specific to it.

1. **Read first.** The Java the task names (`~/git/knowvah/plantuml/src/main/java/net/`), quoted with `file:line`; the module
   you change; `docs/catalog.md`; and `ls .agent-notes | grep -iE "ssq|csq|ctc"`.
2. **Red, then green.** Change the test first. A test asserts exact values: an attribute, a key list, a warning.
3. **Measure, alone:** the task's tests, then `compare`.
4. **Commit** in Conventional Commits: lines of 80 or less, footer `Refs: #313`, and the harness's `Co-Authored-By` trailer.
5. **Note** anything unexpected in `.agent-notes/stf-<task>.md`, using the template in `~/.claude/rules/memory.md`.

**Every task:**
- Agent: inline, the orchestrator. One writer at a time.
- Observability: N/A, no new observable operations. Rollback: Reversible, revert the commit.
- Never fit a value. Write-sets are plans: change another file here when the work needs it, and journal why.

## Measurement commands

Run them from the repository root, one at a time, never beside a gate.

```sh
SNAP=plans/caller-theme-config/measurements/theme-snapshot.mts
EQ=plans/state-theme-fields/measurements/field-equivalents.mts
CTC_SHARDS=8 npx tsx $SNAP capture /tmp/stf-base     # T0 only
CTC_SHARDS=8 npx tsx $SNAP compare /tmp/stf-base     # after every task; about 50 s
npx tsx $EQ capture /tmp/stf-equivalents.json        # T0 only; prints "missed 0"
npx tsx $EQ check /tmp/stf-equivalents.json          # from T4; before that it fails by design
scripts/oracle-render.sh <absolute-out-dir> <puml...>   # jar renders; delete the svek-*.dot files it leaves
```

- `compare` exits 1 on any difference. `CTC_ONLY=<substring>` narrows it while you work; a task is measured on all inputs.
- T1's rows are new inputs. Capture them from the T1 commit, before T2 edits `src`: run `capture` again into `/tmp/stf-base`
  with only fixtures and the gate changed.
- If `/tmp` is lost: with a clean tree, `git checkout <T1 sha> -- src`, capture both, `git checkout HEAD -- src`.

## Quality gates

```sh
uptime   # above ~10, wait: vitest's 5 s timeouts then fail with no real difference
npm test -- --maxWorkers=4
npm run typecheck && npm run lint && npm run build && npm run format:check
```

- `npm test` took 7 minutes 16 s at planning with every core. Run it in the background and keep the log.
- Use `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0, so read the count.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate runs.
- The complexity hook blocks files over 500 lines and functions over 30 NLOC, CCN 10 or 5 parameters.
- A changed export or module header needs `npm run catalog`. A cuca fork that leaves needs
  `npx tsx scripts/update-cuca-fork-pin.ts` in the same commit; that diff may only remove entries.

## Batch close

1. Run the quality gates and `compare`.
2. Tick the overview and the README, journal the counts and the close sha, and commit.
