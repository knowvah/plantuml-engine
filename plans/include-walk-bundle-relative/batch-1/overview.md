# Batch 1: walk, jar fixtures, playground

Run in order, inline, one commit each. T2 and T3 both need T1's fix.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-walk.md) | The walk ignores relative targets in bundle text | inline | `include-resolver.ts`, 1 test file, `DIVERGENCES.md` | T0 | [x] |
| [T2](T2-jar-fixtures.md) | Every archimate style include, against the jar | inline | `tests/fixtures/archimate-includes/`, 1 test file | T1 | [x] |
| [T3](T3-playground.md) | Un-fixme the playground case, correct the docs | inline | `playground-stdlib.spec.ts`, `playground.md` | T1 | [x] |

**Every commit:** Conventional Commits, lines ≤80, footer `Refs: #228`, then the harness's `Co-Authored-By` trailer.

**Batch close:** run the README gates, tick this table and the README, append the counts and the close sha to the journal,
and commit.
