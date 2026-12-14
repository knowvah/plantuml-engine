# include-walk-bundle-relative (iwb)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #228. Planned unattended on 2026-12-13 at `feature/parity-queue` `ffbeaee93`. The maintainer
ruled on 2026-11-23, in the issue body: async `render()` must work, the playground's `archimate` must render, and nested
files such as `archimate/themes/shared_style` must work "for all the style includes", as identifiers and not paths.

## Objective

`render()`, `renderPages()`, `renderAll()` and `prepareIncludeStore()` draw diagrams that include the `archimate` bundle
(`$ARCH_LOCAL = %true()` excepted, D2), and so does the docs playground. Today the prefetch walk reads the relative
include in `Archimate.puml`'s dead `!if ($ARCH_LOCAL == %true())` branch, tries to fetch it as a URL, and fails the whole
render.

**The fix:** inside the text of a stdlib bundle file, the walk ignores relative include targets. The jar never resolves
one, so nothing it draws is lost (D1). Amended during execution: the relative targets of a theme body are still requested,
because the jar resolves them beside the diagram, but a miss is tolerated. Bracketed targets such as
`<archimate/themes/shared_style>` already resolve by name through the registry, and must keep doing so.

## Starting state, measured 2026-12-13 on `ffbeaee93`

| What | Result |
|---|---|
| `prepareIncludeStore` on any probe that names `<archimate/Archimate>` | rejects with `IncludeResolveError … themes/shared_style.puml` |
| The same probes with relative bundle targets ignored (simulated) and the sprite asset store supplied | 0 `compareSvg` diffs against the jar: root file, all 5 themes, `shared_style`, the sequence file, the bundle's own example, 6 corpus rows |
| The same, without the sprite asset store (what the playground does) | drawn without sprite artwork, 9 to 464 diffs. That is #227, not this mission |
| `!theme archimate-saturated from <archimate/themes>` with `shared_style` answering 20 ms late | the walk resolves **without** `<archimate/themes/shared_style>`. The theme's own relative include fails, the walk swallows that (theme misses are optional) and stops waiting for its siblings. Same cause, same fix |
| Relative includes in the vendored stdlib | 17. In the jar, none resolves inside the library (D1). One in a theme body resolves beside the diagram (D1 amendment) |
| `$ARCH_LOCAL = %true()` | the jar prints an error page; so do we, and so we will after the fix (D2) |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt, and
  tags `include-walk-bundle-relative/pre-squash`. Never push: the user reviews, signs, pushes and merges.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run catalog:check
npm run test:e2e        # from batch 1 on
npm run docs:build      # from batch 1 on
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/`, `plans/` or `packages/` while a gate is running.
- If `packages/*/generated` is missing, run `npm run build:stdlib` first.

## Stop conditions (halt, journal, report)

1. A bundle file is found whose relative include the jar does resolve. That contradicts D1.
2. A conformant corpus row is lost.
3. `dist/*.d.ts` changes, or an existing typed walk error (`CspIncludeError`, `CorsIncludeError`, `IncludeResolveError`,
   `CircularIncludeError`, `StdlibNotBundledError`) stops being thrown for a target written in the user's own source.
4. The same gate fails on 2 consecutive fix attempts.
5. A finding contradicts D1 to D4. Amend `decisions.md` with the date, then halt.
6. A fix needs a write outside this repository.

**Not a stop:** a file outside a task's write-set, inside this repository. Change it and journal why.

## Push-forward (decide, journal, continue)

- How the walk records that it is inside bundle text (a field on `WalkPath` is the suggestion in T1).
- Test names, and which existing test file a case goes in.
- Doc wording, as long as it states D1 and D2.

## Blast radius

- **Data model:** none. Store keys are unchanged.
- **API:** no signature changes. Calls that used to reject now resolve. One narrowing: a caller's `fetcher` is no longer
  asked for a relative target that a bundle file names (D1, "Consequence"), theme bodies excepted (D1 amendment).
- **Dependencies:** none. The playground sends one failed page-relative request fewer, except for a diagram with an
  archimate theme.

| File | Action | Task |
|---|---|---|
| `src/core/include-resolver.ts` | Modify | T1 |
| `tests/unit/stdlib-registry-prefetch.test.ts` | Modify | T1 |
| `DIVERGENCES.md` (the include section, near line 590) | Modify | T1 |
| `tests/fixtures/archimate-includes/` | Create | T2 |
| `tests/integration/archimate-includes.test.ts` | Create | T2 |
| `tests/e2e/playground-stdlib.spec.ts`, `docs-site/playground.md` | Modify | T3 |
| `planning/next-missions.md`, `.agent-notes/ps-T5.md`, `.agent-notes/iwb-T4.md` | Modify / Create | T4 |

`docs-site/divergences.md` is generated from `DIVERGENCES.md` and gitignored. Do not edit it.

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: walk, jar fixtures, playground](batch-1/overview.md) | T1, T2, T3 | [x] |
| [exit](batch-exit/overview.md) | T4 | [x] |
| [squash](batch-squash/overview.md) | T5 | [x] |

## Done when (issue #228)

- [x] `render(src, { stdlibRegistry })` draws the issue's own source, with 0 diffs against the jar when the sprite asset
      store is supplied.
- [x] Every archimate style include resolves through the async path at 0 diffs: `themes/shared_style`, the five themes,
      and `ArchimateSequenceDiagramSupport`.
- [x] The playground draws `archimate`: its e2e case is a `test`, not a `test.fixme`, and passes.
- [x] A missing include in the user's own source still rejects with the same typed error as before.
- [x] No document says `archimate` fails in the playground or through `render()`.
- [x] All gates pass, and no conformant row is lost.

## Documents

- [decisions.md](decisions.md): D1 to D4, operational readiness, documentation that disagrees with the code.
- [decision-journal.md](decision-journal.md): appended during execution.
- [probes/](probes/): the sources measured during planning. T2 turns them into fixtures.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It is deliberately not
regenerated, because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **What renders now.** Diagrams that include the `archimate` bundle draw through `render()`, `renderPages()`,
  `renderAll()` and `prepareIncludeStore()`, and in the docs playground. The root file, `shared_style`, all five themes, the
  sequence file and the bundle's own example have 0 diffs against the jar with the sprite asset store supplied. Without
  it, as in the playground, they draw without icons (#227).
- **What still ends on an error page.** `$ARCH_LOCAL = %true()` with `Archimate.puml`, as in the jar (D2).
- **Tasks.** 6 of 6 (T0 to T5).
- **For review: the D1 amendment.** D1 said the jar never resolves a relative include in bundle text. That is wrong for a
  stdlib theme, which the jar evaluates in the folder of the diagram. So a theme's relative target is still requested, once
  per render, and a miss is tolerated. Skipping it would have broken a diagram that the jar draws.
- **Gates.** All pass; counts in the journal. No conformant row lost.
- **Follow-ons.** #351 (archimate stereotypes in class, object and sequence), #352 (computed include targets), and a
  comment on #247.
