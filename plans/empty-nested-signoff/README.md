# empty-nested-signoff (ens)

**At every start and after every compaction, read these first:**

1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. the current batch's `overview.md` and its task file

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #229, ruled by the maintainer on 2026-11-23 (appended to the issue body). Planned unattended
on 2026-12-13 at `feature/parity-queue` `739c199a7`.

## Objective

Carry out the #229 ruling, and nothing beyond it. `authored:json/empty-nested` (`{"o": {}, "a": [], "n": {"x": {}}}`)
keeps its drawing. Its residue is recorded as an accepted Smetana-family delta in `DIVERGENCES.md`, and the row is
signed in `oracle/accepted-divergences.json`.

> Ruling 2026-11-23: this is Smetana vs graphviz/dot again. Our dot implementation is better than the port PlantUML
> attempted; we are proud of it and accept these deltas, since our drawing is still really good. Record the deltas as
> accepted (Smetana family, ruling 2026-08-09) in DIVERGENCES.md and sign the rows.

This is a documentation and ledger change. No file under `src/` or `tests/` changes, and no pin moves.

## Starting state, measured 2026-12-13 on `739c199a7`

`npx tsx plans/json-family-followons/tools/residue.mts json empty-nested --authored` (seconds):

| Measure | Value | Pinned in `oracle/goldens/json-family-positional.json` |
|---|---|---|
| node / path / dw / dh | 9.375 / 9.901 / 1 / 9 | the same |
| `rect/@x` | 4.137 | not pinned per attribute |
| `json-family-structural.json` | `json/empty-nested` is in `clean` | yes |

- Elements, labels, colours and structure equal the jar's (structurally clean). Only positions and sizes differ.
- `DIVERGENCES.md` does not name the row. `oracle/accepted-divergences.json` has 37 entries and none for the json family.
- The counterfactual table is in the #229 body and in `plans/empty-block-ink/decision-journal.md` row 6. The probe
  tree `/tmp/ebi-probe` no longer exists. Do not rebuild it: the ruling settles the row (D3).

## Branch

- `feature/parity-queue`, already checked out. Every queue mission stacks on it.
- Do not create another branch, and do not merge main into this one.
- One unsigned commit per task, in the main checkout, serially.
- The squash batch collapses the mission into **one commit** on the base sha named in the execution prompt, and tags
  `empty-nested-signoff/pre-squash`.
- Never push. The user reviews, signs and pushes.

## Quality gates (at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- `plans/` and `oracle/` count as code, so the docs-only narrowing in CLAUDE.md does not apply.
- Batch 1 also runs `npm run docs:build`: the docs site publishes `DIVERGENCES.md` as a page.
- Never write under `src/`, `tests/`, `docs/`, `oracle/` or `plans/` while a gate is running.

## Stop conditions (halt, journal, report)

1. The residue no longer measures 9.375 / 9.901 / 1 / 9, or the row is no longer structurally clean. The ruling was
   made on those numbers.
2. Carrying out the ruling appears to need a change under `src/`, to a test, or to a pinned ceiling (D4).
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D7 or the ruling. Amend `decisions.md` with the date, then halt.
5. A fix needs a write outside this repository.

A file outside a task's write-set but inside this repository is not a stop. Change it when the work needs it, and
journal why.

## Push-forward (decide, journal, continue)

- The wording of the paragraph and of the ledger `reason`, within D1 to D3.
- Escapes that `npm run docs:build` needs in `DIVERGENCES.md`.
- Rerunning a timed-out test at lower load before calling it a finding.
- A `gh` comment that is denied: put its text in the journal and go on.

## Blast radius

- **Data model, API, dependencies, behaviour:** none. No rendered byte changes.
- **Readers of the ledger:** `tests/oracle/svg-conformance/emitter.golden.test.ts:95-160` checks the entry's shape.
  `scripts/svg-parity-dashboard.ts:155` matches ids against survey slugs, so an `authored-json/` id matches no row.

| File | Action | Task |
|---|---|---|
| `DIVERGENCES.md` | Modify | T1 |
| `oracle/accepted-divergences.json` | Modify | T1 |
| `planning/next-missions.md` | Modify | T1, T2 |

## Batches

| Batch | Tasks | Status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: record and sign the row](batch-1/overview.md) | T1 | [x] |
| [exit](batch-exit/overview.md) | T2 | [x] |
| [squash](batch-squash/overview.md) | T3 | [x] |

## Done when

- [x] `DIVERGENCES.md` names `authored:json/empty-nested` as accepted, with its residue, its mechanisms and the ruling.
- [x] `oracle/accepted-divergences.json` holds one in-force entry for the row, signed by the 2026-11-23 ruling.
- [x] `planning/next-missions.md` no longer lists #229 as waiting on a ruling.
- [x] `git diff <base> HEAD -- src tests oracle/goldens` is empty.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` and
      `npm run docs:build` pass.

## Documents

- [decisions.md](decisions.md): D1 to D7, operational readiness, and the auto-confirmed decisions.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md) and [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command here. It was not regenerated,
because the SessionStart hook compares it with the live `.claude/settings.json`.

## Summary (2026-12-13)

- **Ruling carried out:** #229 (2026-11-23). `authored:json/empty-nested` keeps its drawing, and its residue
  9.375 / 9.901 / 1 / 9 is accepted as a Smetana-family delta.
- **Two records:** a paragraph in `DIVERGENCES.md`, "Smetana-backed diagram types", and the entry
  `authored-json/empty-nested` in `oracle/accepted-divergences.json`. Both say that the last 1 px in y was not isolated
  to a source, and that U-CLIP was inferred and not emulated.
- **Tasks:** 4 of 4 (T0 to T3). No stop condition was hit, and no file outside the write-sets changed.
- **Gates on the final tree:** `npm test` 2568 files and 57083 tests passed, coverage 97.28 / 93.18 / 97.72 / 98.22.
  typecheck, lint, build, format:check and docs:build exit 0. Only this summary and the journal were written after them.
- **Follow-on:** 30 other authored json-family rows are neither conformant nor named (D5). It is recorded in
  `planning/next-missions.md` and on #136.
- **Review (2026-12-13):** 5 findings fixed, 1 refuted, documents and ledger text only (journal rows 7 and 8).
