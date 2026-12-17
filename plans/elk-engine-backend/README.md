# elk-engine-backend (eeb)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #265 (maintainer ruling 2026-11-24 in its body). Planned unattended on 2026-12-15 at
`feature/parity-queue` `71aac19f5`.

## Objective

`!pragma layout elk` is laid out through the `ElkBackend` seam (`src/core/elk/elk-backend.ts`), whose only backend
is elkjs 0.12.2, driven synchronously through its worker dispatcher, a non-public API (`elkjs-backend.ts`). The
ruling: `@knowvah/elk-engine` (a TypeScript ELK port, EPL-2.0, zero dependencies, synchronous object model)
replaces elkjs as the **only** backend. elkjs leaves `package.json` and the bundle, and `elkjs-backend.ts` goes
with it. This mission adds a backend over elk-engine's object model that mirrors upstream's `elk/proxy/` layer (D1),
measures every ELK fixture through both backends (D5), switches `loadElk()`, deletes elkjs (D6), and updates
DIVERGENCES, NOTICE and CLAUDE.md.

**Done when**
- [x] `loadElk()` returns an elk-engine backend that passes `tests/unit/elk/elk-backend.contract.ts` unchanged
      (every value `toBe` the jar's).
- [x] `measurements/ab-report.md` lists all 93 ELK fixtures. Every row is either byte-identical under both backends,
      or has a jar diff count with elk-engine ≤ with elkjs (D9).
- [x] `renderSync(src, { elk: await loadElk() })` and `render(src)` lay out an ELK diagram; a Playwright case renders
      one in the playground through `render()`'s lazy load, with no worker.
- [x] `git grep -n elkjs -- src tests scripts vite.config.ts package.json` prints only the licence-page lines #282
      owns and the boundary guard's pattern (T4); `npm ls elkjs` is empty;
      the built `dist/` contains `import("@knowvah/elk-engine")` and no elkjs.
- [x] `dist/*.d.ts` unchanged except doc comments (stop 2); `DIVERGENCES.md`, `NOTICE`, `CLAUDE.md:97-98`, ADR-002
      and `docs/catalog.md` describe elk-engine.
- [x] All gates green.

## Starting state, measured 2026-12-15 on `71aac19f5`

- Baseline: `npm test` 2583 files passed (1 skipped), 58407 tests passed, exit 0; coverage 97.33/93.3/97.74/98.28;
  `npm run lint` exit 0.
- Spike (`measurements/spike/`): one cluster + three nodes + two edges, bit-equal between elk-engine 1.2.3's object
  model and elkjs 0.12.2. elk-engine's tarball for that spike was extracted to `/tmp/elkpkg-265/` (not in the tree).
- The jar bundles ELK **0.12.2**; elk-engine ports ELK `8bca22f4`, which lacks three 0.12.2 commits PlantUML is
  not expected to reach (decisions.md, Conflicts 3).
- 93 ELK fixtures: 16 goldens (class 9, description 6, object 1) + 77 authored in 17 `tests/fixtures/` dirs.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on; the driver has already checked it out.
- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `elk-engine-backend/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run test:e2e   # T3 adds a playground ELK case
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/` or `docs/` while a gate is running.
- Any task that adds or removes an export under `src/` runs `npm run catalog` (drift-gated) before its gates.
- A `TestTimeoutError` under high load is not a finding: rerun that file alone at lower load.
- Write mission tools as `.mts`/`.mjs` run by `npx jiti` or `node`, with literal commands: the autonomous profile
  allows those and does not allow `java` or ad-hoc shell scripts. Do not edit the profile.

## Stop conditions (halt, journal, report)

1. An ELK row's jar diff count rises, or a conformant row stops being conformant, under elk-engine (D9). Enter
   diagnosis (`~/.claude/rules/diagnosis.md`): attribute it to the ELK delta (decisions.md Conflicts 3), an
   elk-engine port defect, or our backend, with `file:line`. A defect in our backend is fixed here. A defect in
   elk-engine is written up as `.agent-notes/eeb-elk-engine-<topic>.md` with a minimal ELK graph that reproduces
   it, and then the mission halts. elk-engine is outside the write boundary, and raising a pin is maintainer-only.
2. A `dist/*.d.ts` change other than a doc comment, or any change to the signature of `loadElk`, `ElkBackend`,
   `RenderOptions.elk` or `LayoutServices`.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1–D9. Amend `decisions.md` with the date, then halt.
5. A fix that needs a write outside this repository (`~/git/knowvah/elk-engine`, `~/git/knowvah/elk`, dot-engine,
   `~/git/knowvah/plantuml`).
6. `npm install` cannot fetch `@knowvah/elk-engine@1.2.3` (auth or network): halt as blocked, quoting npm's error.
7. Anything that would add a `DIVERGENCES.md` entry or touch the licence page (`src/diagrams/version/License.ts`,
   its test, its accepted-divergence rows): #282 owns the licence credit.

**These are not stops:**
- A file outside a task's write-set inside this repository. Change it and journal why (e.g. a test whose comment or
  `describe` title names elkjs).
- A row whose diff count *falls*: re-pin it down, journal slug, old → new, and the mechanism.
- A separate mechanism found on the way: measure it, file a `queue:ready` issue with the measurement and
  `file:line`, continue.

## Push-forward (decide, journal, continue)

- File layout inside `src/core/elk/` for the new backend (one module or two), within the 500-line and complexity
  hooks; names follow `elk-engine-*.ts`.
- Wording of comments and docs that drop elkjs.
- Whether a deleted elkjs test case is ported (seam behaviour) or dropped (elkjs-only, e.g. the dispatcher pin).
- The A/B script's harness details, as long as both backends get identical options.

## Blast radius

- **Data model:** none. Pin and baseline JSON move only per D9.
- **API:** no signature change. `loadElk()` now returns an elk-engine backend and also works in a Web Worker. The
  runtime dependency `elkjs` (EPL-2.0 OR GPL-3.0-or-later) is replaced by `@knowvah/elk-engine` (EPL-2.0), still
  imported, never inlined (ADR-002). `feat`, not breaking.
- **Dependencies:** `@knowvah/elk-engine@1.2.3` in; `elkjs` out. CI must be able to read the private GitHub
  Packages mirror of elk-engine (decisions.md D4, maintainer check).

## Batches

| Batch | Tasks | Done |
|---|---|---|
| [batch-0](batch-0/overview.md) | T0 commit the brief, snapshot d.ts | [x] |
| [batch-1](batch-1/overview.md) | T1 dependency + elk-engine backend + contract | [x] |
| [batch-2](batch-2/overview.md) | T2 A/B measurement; T3 switch `loadElk`, re-pins, e2e; T4 remove elkjs | [x] |
| [batch-exit](batch-exit/overview.md) | T5 docs, notes, close-out | [x] |
| [batch-squash](batch-squash/overview.md) | T6 one commit on the base | [x] |

Also: [decisions.md](decisions.md) · [diagrams/component-map.md](diagrams/component-map.md) ·
[diagrams/data-flow.md](diagrams/data-flow.md) · [decision-journal.md](decision-journal.md)

## Summary (2026-12-15)

- **Tasks:** T0–T5 done as planned; T6 squashes. Commits per task: T0 `3b0211b2f` (+ start record `953c6d426`), T1
  `ba60f2d88`, T2 `2c9448dee`, T3 `16e0f7256`, T4 `33df0a31d`, T5 the close-out commit.
- **A/B (T2):** 93 of 93 ELK fixtures byte-identical under elkjs 0.12.2 and elk-engine 1.2.3, under both the
  deterministic and the jar measurer; 0 differs, 0 error. Re-pins: none. Censuses (class, object, c4, component,
  unknown): no ELK row moved; the class census equals an elkjs-control run on all 1176 rows.
- **Render time (all 93 rows × 2 measurers):** elkjs 3800 ms, elk-engine 1737 ms.
- **Bundle:** no ELK chunk before or after: elkjs was external (`import("elkjs/lib/elk-worker.min.js")`), elk-engine
  is external (`import("@knowvah/elk-engine")`). Core `plantuml-engine.js` 4622754 → 4619528 B, `.cjs` 3723684 →
  3721238 B. `dist/*.d.ts`: doc comments only.
- **Gates at close:** `npm test` green at T4 (2581 files, 58408 tests, coverage 97.33/93.3/97.74/98.28 = base); the
  T5 run hit one `TestTimeoutError` at load ~30 (`repin-1b659af4e-fixtures.test.ts`), which passes alone (176
  tests), and T5 touches no `src/` or `tests/` file. typecheck, lint, build, format:check, docs:build, test:e2e (34)
  green.
- **Decisions:** 19 journal rows; flagged for review: row 5 (mapping errors throw at `setProperty`), row 11 (census
  JSONs not regenerated), row 15 (`Core.melk` cited in place of the generated `CoreOptions.java`).
- **Known follow-ups:** #282 (licence page credit; `License.ts:122`, `License.test.ts:115` still say elkjs ships,
  and their text reaches `dist/*.map` `sourcesContent`). D4 maintainer check: CI read access to the private
  `@knowvah/elk-engine` package. `measurements/elk-ab.mts` no longer runs (it imports the deleted elkjs backend); its
  report is the record.
