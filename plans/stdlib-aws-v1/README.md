# stdlib-aws-v1 (sa1)

**Withdrawn 2026-12-14, the day 0.5.0 released it.** The maintainer ruled not to ship the bundle; see
[decisions.md](decisions.md) D7.

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #226. Planned unattended on 2026-12-13 at `feature/parity-queue` `4cffd8766`. The maintainer
ruled on 2026-11-23: "option 1, publish the legacy aws (v1) stdlib bundle."

## Objective

Ship the legacy `aws` v1 stdlib bundle in `@knowvah/plantuml-stdlib-aws`, as a remote manifest at the `./aws.remote`
subpath with its assets copied verbatim. Serve it from the docs site at `/stdlib/aws/` and register it in the playground,
so issue #172's own repro draws there.

The library already resolves and renders this bundle (#172: 0 `compareSvg` diffs against the oracle). This is packaging,
hosting, licence text and documentation. No `src/` change is expected.

## Before the merge: one fact the maintainer must see

**The issue's licence evidence is for a different repository.** It says CC BY-ND 2.0, which is the licence of
`awslabs/aws-icons-for-plantuml` (`awslib*`). `aws` v1 comes from `milo-minderbinder/AWS-PlantUML`, which is **MIT,
(c) 2015 Chris Passarello**. That repo says its sprites were generated from Amazon's "AWS Simple Icons" set, and no
separate licence for that artwork was found (D2).

- This mission ships the true licence and says what is unconfirmed. It does not repeat the CC BY-ND claim for `aws` v1.
- Merging to `main` publishes to npm automatically (`.github/workflows/release.yml`), and a published version cannot be
  removed after 72 hours (`PUBLISHING.md`). The merge is the last point to object, so the squash commit body and the final
  report must both carry this fact.

## Starting state, measured 2026-12-13 on `4cffd8766`

| What | Value |
|---|---|
| `assets/stdlib/aws` | 1314 files, 113,708,499 B: 1313 `.puml` and one `README.md`. Largest file 1,031,063 B. No two paths collide when lowercased. |
| `stdlib-aws` published | 0.4.0, 8,346,973 B unpacked |
| `stdlib-aws` with `aws` added (trial pack in `/tmp`) | 7,216,311 B tarball, 122,054,773 B unpacked, 2217 files; `npm pack` took 13 s at load ~45 |
| Limits | jsDelivr: 150 MB per npm package. GitHub Packages: tarball under 256 MB. GitHub Pages: site 1 GB, deploy 10 min. (Evidence in D4.) |
| Docs site `dist/` | ~48 MB today (`plans/playground-stdlib/README.md`, summary); about 160 MB after |
| Corpus fixtures using `<aws/…>` | 5, all in `tests/corpus/class/`. They read `assets/stdlib` directly, so no survey row moves. |

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt, and
  tags `stdlib-aws-v1/pre-squash`. Never push, and never run `npm publish`: the user reviews, signs, pushes and merges.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm run build:stdlib
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
npm run test:e2e        # from batch 1 on
npm run docs:build      # from batch 1 on
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- Never write under `src/`, `tests/`, `docs/`, `plans/` or `packages/` while a gate is running.
- **CI is cold and this checkout is not.** The exit batch runs the suite twice after deleting `packages/*/assets`
  (`.agent-notes/si12-stdlib-packaging.md`).

## Stop conditions (halt, journal, report)

1. Anything needs a byte of an `assets/stdlib/aws` file to change, or a shipped copy differs from the committed sha256 in
   `assets/manifests/aws.json` (D3).
2. You find terms that forbid redistributing this bundle (D2).
3. The packed `stdlib-aws` exceeds 150,000,000 B unpacked (D4).
4. The same gate fails on 2 consecutive fix attempts.
5. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt.
6. A `src/` change would alter a published export or `dist/*.d.ts`.
7. A fix needs a write outside this repository.

**These are not stops** (journal each):
- A file outside a task's write-set inside this repository. Change it and journal why.
- A CI step you cannot run locally. Say in the summary that it is unverified until CI runs.
- The licence question in D2, unless stop 2 fires. It is already surfaced to the maintainer.

## Push-forward (decide, journal, continue)

- Exact wording of README and attribution text, as long as it states every fact D2 lists.
- How to restructure the pack test so each package is packed once (T1).
- Raising a test's own time budget when `npm pack` of the larger tree needs it, with the measurement cited.

## Blast radius

- **Data model:** none. `StdlibRemoteManifest` is unchanged.
- **API:** additive. New subpath `@knowvah/plantuml-stdlib-aws/aws.remote`; new export `awsRemote` there and in
  `-stdlib-aws`, `-stdlib-all` and `-all`. No `src/` or `dist/*.d.ts` change.
- **Consumers:** installing `-stdlib-aws`, `-stdlib-all` or `-all` grows from about 8 MB to 122 MB unpacked for that
  package (7.2 MB download).
- **Dependencies:** none added. No new package, so no new npm trusted publisher (D1).
- **Release:** a `feat` commit, so the merge cuts a minor release of all ten packages.

| File | Action | Task |
|---|---|---|
| `scripts/build-stdlib-packages/package-specs.ts` | Modify | T1 |
| `packages/stdlib-aws/{package.json,README.md,LICENSES.md,.gitignore,scripts/copy-assets.mjs}` | Modify | T1 |
| `packages/stdlib-aws/licenses/aws/LICENSE` | Create | T1 |
| `tests/unit/{stdlib-package-files,stdlib-packages,stdlib-eager-omission}.test.ts`, `tests/integration/stdlib-remote-e2e.test.ts` | Modify | T1 |
| `scripts/build-stdlib-packages/emit-all-index.ts`, `tests/unit/stdlib-all-exports.test.ts` | Modify | T2 |
| `packages/stdlib-all/{README.md,LICENSES.md}`, `packages/all/{README.md,LICENSES.md}` | Modify | T2 |
| `docs-site/copy-stdlib-assets.mjs`, `docs-site/.vitepress/theme/{playground-render.ts,stdlib-packages.d.ts}`, `docs-site/playground.md` | Modify | T3 |
| `tests/unit/docs-site/playground-render.test.ts`, `tests/e2e/playground-stdlib.spec.ts` | Modify | T3 |
| `docs/stdlib-remote.md`, `planning/s4-stdlib-audit.md`, `plans/si5b-stdlib/decisions.md`, `.github/workflows/docs.yml` (comment) | Modify | T4 |
| `planning/next-missions.md`, `.agent-notes/sa1-*.md` | Modify / Create | T5 |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: package, meta-packages, playground](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: documentation](batch-2/overview.md) | T4 | [x] |
| [exit](batch-exit/overview.md) | T5 | [x] |
| [squash](batch-squash/overview.md) | T6 | [x] |

## Done when (issue #226)

- [x] `npm pack` of `stdlib-aws` contains all 1313 `aws` `.puml` files, each matching its committed sha256.
- [x] `@knowvah/plantuml-stdlib-aws/aws.remote` exports `awsRemote`, and the `-aws` and `-stdlib-all` indexes re-export it.
- [x] The playground draws #172's repro. Its e2e case is a `test`, not a `test.fixme`, and it passes.
- [x] `/stdlib/aws/` on the built site carries the MIT licence of AWS-PlantUML beside the files, and no CC BY-ND text as
      that bundle's licence.
- [x] No document says `aws` v1 is unavailable, deferred, or CC BY-ND.
- [x] All gates pass, including two cold runs.

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [evidence/AWS-PlantUML-LICENSE.txt](evidence/AWS-PlantUML-LICENSE.txt): upstream's licence, verbatim.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It is deliberately not
regenerated, because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

**Before the merge:** `aws` v1 is MIT, (c) 2015 Chris Passarello, from milo-minderbinder/AWS-PlantUML. It is not CC BY-ND
2.0, which #226 assumed and which belongs to `awslib*`. Its sprites were generated from Amazon's "AWS Simple Icons" set,
and no separate licence for that artwork was found, so those terms are unconfirmed. Merging to `main` publishes all of this
to npm, and a version cannot be removed after 72 hours.

- **Tasks:** T0 to T5 done, then T6 squashes. No stop condition fired, and no question was filed.
- **Decisions:** D1 to D6 stand as written. The journal lists the files changed outside the write-sets.
- **Sizes:** `stdlib-aws` goes from 8,346,973 B (0.4.0) to 122,223,074 B unpacked, a 7,229,101 B download. The docs
  `dist/` is 153,576,002 B.
- **Gates:** all green at every batch close and on the final tree, plus two cold runs (57,022 tests passed each time). No `src/` or `dist/*.d.ts`
  change.
- **Found on the way:** one e2e run failed on an older race in the demo app, which overwrote source typed before its startup
  example loaded. Fixed in `demo/app.ts`, with a test that holds the example back.
- **Unverified until CI runs:** the larger Pages artifact in `docs.yml`, and the longer pack in `release.yml`.
- **Follow-ups:** two stale statements in other packages, in `.agent-notes/sa1-T5.md`.
