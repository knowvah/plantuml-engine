# include-resolution (icr)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub umbrella #237, with members #247, #241 and #352. Planned unattended on 2026-12-13 at
`feature/parity-queue` `056693a43`.

## Objective

`!include`, `!includesub`, `!import`, `!theme` and `puml.read` find a file the way upstream does. A path resolves in the
folder of the file that names it, then in each imported archive. An include is remembered by (file, selector). An
unmatched selector is an error. The prefetch walk asks for the files the interpreter will open.

## Mechanism

- Upstream keeps one `PathSystem` on `TContext`: a current folder and a shared list of archives. `executeInclude` and
  `executeIncludesub` move the folder to the file's parent and restore it afterwards (`tim/TContext.java:1140-1141`,
  `:1162`, `:864-865`, `:896`). Ours has no folder: `IncludeExecutor#find` (`src/core/tim/IncludeExecutor.ts:198`) tries
  the written name, then each `!import` prefix.
- Upstream remembers `[canonical path, selector]` (`TContext.java:1114-1120`). Ours remembers the written name (`:74`,
  `:82`).
- The walk (`src/core/include-resolver.ts:252-317`) has no folder and no archives, and it requests computed names as if
  they were literal.

Java citations are to the oracle pin `b066ee08c`, under `src/main/java/net/sourceforge/plantuml/`. The local Java HEAD
is past it: read `git -C ~/git/knowvah/plantuml show b066ee08c:<path>`.

## Starting state, measured 2026-12-13 on `056693a43`

93 probes, 7 of them upstream's own `group2896`, each rendered by the jar and by the port in three ways. A row agrees
when the jar draws and we are at 0 diffs, or when both print an error page.

| Way | What it is | Agree now | Prototype |
|---|---|---|---|
| `sync` | `renderSync`, the store holds every file | 35 | 88 |
| `hosted` | `render()` with that store and a fetcher that always fails | 26 | 88 |
| `async` | `render()` with no store and a fetcher that serves the files | 24 | 81 |

The prototype is [measurements/prototype.patch](measurements/prototype.patch). It proves the rules in `decisions.md`.
It is not the implementation: it ignores the size limits, has no tests, and passes state in ways D1 does not want.
Every row short of agreement after it is named in [decisions.md](decisions.md#rows-that-stay-open).
[measurements/plan-baseline.txt](measurements/plan-baseline.txt) has both runs, row by row.

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `include-resolution/pre-squash`.
- Never push. The user reviews, signs and pushes.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait if you can: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run test:e2e && npm run docs:build   # batch 3 and exit: the playground uses the walk
```

- Run them in the background: a foreground call stops at 10 minutes.
- `npm run catalog` after a header or export change (drift-gated).
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.

## Measurement commands (repo root)

```sh
M=plans/include-resolution/measurements
python3 -I $M/make-probes.py /tmp/icr/probes
$M/capture.sh /tmp/icr/probes /tmp/icr/jar            # about 4 minutes; one case: add its name
npx tsx $M/measure.mts "$PWD" /tmp/icr/probes /tmp/icr/jar [part-of-name]
```

## Stop conditions (halt, journal, report)

1. A conformant row is lost, or a pinned golden would have to be re-captured or removed.
2. A fixture of #228 (`tests/fixtures/archimate-includes/`) stops passing.
3. A probe that agrees in the prototype cannot be made to agree.
4. A typed walk error (`CspIncludeError`, `CorsIncludeError`, `IncludeResolveError`, `StdlibNotBundledError`,
   `CircularIncludeError`) stops being thrown for a missing literal target in the user's own source.
5. Any `dist/*.d.ts` change other than a comment.
6. A finding contradicts D1 to D9. Amend `decisions.md` with the date, then halt.
7. The same gate fails on 2 consecutive fix attempts.
8. The walk would send a url the security profile refuses, or a key that leaves its archive (D3).
9. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- Names and signatures inside `src/core/nio/`, and how the walk splits into files, within the size limits.
- Extra probes for a shape the Java shows and the 93 miss, each with its jar oracle.
- Rerunning a timed-out test at lower load before calling it a finding.
- A `gh` call that is denied: put its text in the journal and go on.

## Blast radius

- **Data contract:** `IncludeStore` keys. A target named in the diagram keeps its key as written. A relative target
  named in `lib/a.iuml` is now looked up, and requested from the `fetcher`, as `lib/b.iuml`, where it was `b.iuml`.
  This is what the umbrella asks for (D2).
- **API:** no signature changes.
- **Dependencies:** none. Diagrams with nested includes send different requests (D6, D7).
- **Corpus:** no corpus row has a local `!include` or an `!import`, so no survey row should move.

| File | Action | Task |
|---|---|---|
| `tests/fixtures/include-resolution/` | Create | T1 |
| `tests/helpers/include-cases.ts` | Create | T1 |
| `tests/integration/include-resolution.test.ts` | Create; rows move in T3 to T6 | T1 |
| `src/core/nio/*.ts`, `tests/unit/core/nio/*.test.ts` | Create | T2 |
| `src/core/tim/IncludeExecutor.ts`, `DiagramExtractor.ts`, `StartUtils.ts` | Modify | T3 |
| `src/core/tim/UncommentReadLine.ts` | Create | T3 |
| `src/core/tim/{ThemeExecutor,EaterTheme,TContext}.ts` | Modify | T4 |
| `src/core/include-resolver.ts`, `include-targets.ts` | Modify | T5, T6 |
| `src/core/include-prefetch-walk.ts` | Create (`include-resolver.ts` is at 421 of 500 lines) | T5 |
| `tests/unit/core/tim/*.test.ts`, `tests/unit/include-*.test.ts`, `stdlib-registry-prefetch.test.ts` | Modify | T3 to T6 |
| `DIVERGENCES.md`, `README.md`, `docs-site/guide/api.md` | Modify | T7 |
| `docs/catalog.md` | Regenerate | T2 to T6 |
| `planning/next-missions.md`, `.agent-notes/` | Modify | T8 |

**Documentation against code:**

- `IncludeExecutor.ts:102-104` and `TContext.ts` (the `executeIncludeDirective` comment) say that upstream never
  merges the lines of an `!include`d file. It does when the file holds an `@start` block
  (`preproc/DiagramDetector.java:111-113`).
- The header of `include-resolver.ts` and `DIVERGENCES.md` say that a computed target is not prefetched. It is requested
  literally, and the failure rejects (#352).
- `ThemeExecutor.ts` says that the path system need not be ported for a theme. The theme's own lookup needs it (D4).

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: gate](batch-1/overview.md) | T1 | [x] |
| [2: the interpreter](batch-2/overview.md) | T2, T3, T4 | [x] |
| [3: the prefetch walk](batch-3/overview.md) | T5, T6, T7 | [x] |
| [exit](batch-exit/overview.md) | T8 | [x] |
| [squash](batch-squash/overview.md) | T9 | [x] |

## Done when

- [x] #237: `lib.iuml!0` then `lib.iuml!1` draws both blocks at 0 diffs, and `lib.iuml!5` is an error page.
- [x] #247: `nested_relative_include` and the one-level and two-level probes are at 0 diffs, in all three ways.
- [x] #241: an archive's `../c.iuml` and root-relative fallback are at 0 diffs, from the same tree in the store.
- [x] #352: a computed target draws through `render()` when the store holds the file, a url with a percent escape is
      still fetched, and a missing literal target still rejects with its typed error.
- [x] The gate holds every probe in three ways. Each row short of agreement names its reason or its issue.
- [x] The fixtures of #228 pass, and no conformant row is lost.
- [x] All gates pass.

## Documents

- [decisions.md](decisions.md): D1 to D9, the rows that stay open, operational readiness, the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` is kept. It was not regenerated, because the SessionStart
hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

| Member | State |
|---|---|
| #237 (umbrella) | Done. An include is remembered by file and selector, and an unmatched selector is an error. |
| #247 | Done. A relative path resolves in the folder of the file that names it, in all three ways. |
| #241 | Done. An archive is searched after the folder, and nothing leaves it. The port reads no zip file: the host supplies the entries. |
| #352 | Done. A computed target is requested as written, and its failure is left to the interpreter. |

- **Counts:** 105 cases, 12 more than planned. `sync`, `hosted` and `async` agree on 99, 99 and 91 of them. The rows short
  of agreement are in [decisions.md](decisions.md#rows-that-stay-open). The base has 38, 28 and 25.
- **Survey:** 5948 rows, none changed, none lost.
- **API:** one comment changed in `dist/*.d.ts`, no declaration.
- **Filed:** #360, #361 and #364 to build; #362 and #363 need a ruling.
- **`npm run codeql`:** it found `js/regex-injection` in `measure.mts`, since fixed. It still exits 1 on
  `js/bad-tag-filter` at `tests/unit/core/svek/svek-edge-sametail-comment.test.ts:16`, which is on the base and already
  recorded in `planning/next-missions.md`. Fix or dismiss it before a push.
- **Beyond the decisions:** a target in a body is tried in more folders after a miss (journal row 11), and the walk stops
  100 files deep (row 12). The second is a port-only guard, listed in `DIVERGENCES.md` for review.
- **Review (2026-12-14):** journal rows 23 to 29.

Code review: `npm run codeql` exits 1 on the older `js/bad-tag-filter` result in
`tests/unit/core/svek/svek-edge-sametail-comment.test.ts:16`. Revisit before the next push or PR.
