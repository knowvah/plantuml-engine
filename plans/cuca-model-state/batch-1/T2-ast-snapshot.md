# T2: the AST snapshot (decisions.md D4)

**Writes:** `plans/cuca-model-state/measurements/ast-snapshot.mts`.

## Steps

1. Inputs: every `in.puml` under `test-results/dot-cache/state/`, and every `.puml` under `tests/fixtures/` whose first
   diagram block routes to the state engine. Find the routing the way `tests/oracle/svg-conformance/render-fixture-
   state.ts` and the survey do (block extraction, preprocessing, the dispatcher); reuse their helpers rather than
   copying them. Count both sets and print them.
2. For each input, call the state engine's `parseState` with the options the survey uses, and serialise the result to
   stable JSON: object keys sorted, `Map` and `Set` as arrays (sorted for `Set`, insertion order for `Map`), class
   instances as their own enumerable fields, functions dropped, and the keys `entity` and `link` dropped (the
   back-pointers D3 adds). A `ParseRefusal` serialises too: refusals must not move either.
3. `capture <dir>` writes `<dir>/<source-kind>/<slug>.json`. `compare <dir>` re-parses, prints
   `DIFF <slug> <first differing JSON path> <base value> <new value>` per input and a total, and exits 1 on any
   difference. `compare` on an unchanged tree must print 0.
4. Capture to `/tmp/cms-ast-base`, run `compare` once to prove 0, and journal both input counts.

## Acceptance

- Given the T1 tree, when `capture` then `compare` run, then `compare` prints 0 differences and exits 0.
- Given a throwaway edit that renames one state's display in `state-commands-declarations.ts` (reverted after), when
  `compare` runs, then it exits 1 and names the changed path. Journal that you ran it.

Observability: N/A. Rollback: Reversible.
