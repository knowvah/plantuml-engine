# T4: the per-line factories

## Context

T3's contract. Two groups:

- **Loop over `source.lines`, with a local `refusalLineOf(source, i)`:** `ListSpriteDiagramFactory`, `chart`, `board`,
  `regex`, `wire`, `ebnf`, `activity-legacy`, `gantt`, `timing`, `salt`, `nwdiag`, `wbs`, `mindmap`, `packetdiag`,
  `cheneer`.
- **Loop over `seedSourceLines`, with `documentLineOf(source, all, k)`:** `bpm`, `flow`, `help`, `crash`, `dot/parser`,
  `PSystemBasicFactory`, `PSystemSingleLineFactory`. Here `k` already **is** the trace index. The last three are the
  noise-free ones (D4).

## Task

1. First group: `refuse(...)` takes `refusedAt(source, i)`. A failed multi-line command takes the index of its last
   consumed line (`nextIndex - 1` where the code has `nextIndex`). Check each against its command in the Java.
2. Second group: pass `{ line: documentLineOf(...), traceIndex: k }`, with the noise-free index and flag for the three.
3. `final` refusals take index 1 (D5): `chart`, `gantt`, `packetdiag`, `salt`, `crash`, and `state` in T5.
4. Leave every `refusalLineOf` that feeds a `LineLocationImpl` alone (trap 1).

## Write-set

The files above, and the unit tests that pin a refusal's exact shape (listed in
[decisions.md, pre-flight](../decisions.md#pre-flight-planning-2026-12-17-at-13a528eb1)).

## Acceptance

- Given `tests/fixtures/salt/mode-line-is-data.puml`, then the page says line 2 and lists two lines, as the jar's.
- Given `tests/fixtures/unwind-U2/skinparam-only.puml`, then it lists `@startdot`, `@enddot`.
- Given `tests/fixtures/bpm/cov-theme.puml`, then it says line 12 and lists `@startbpm` and a blank line, no Welcome.
- `tests/unit/core/svek/image/legacy-leaf-images.test.ts` stays green, unedited.

## Quality bar

As T1. Observability: N/A. Rollback: Reversible.

Commit: `fix(error): refuse at the exact source line in the line factories` · `Refs: #287`.
