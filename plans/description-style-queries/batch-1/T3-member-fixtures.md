# T3: member #250 fixtures and the authored gate

**Read first:** #250's body; upstream `src/test/resources/vega/stdlib/{archimate,azure}/` (`archimate_deployment`,
`Archimate-Elements`, `azure_simple`, and the twins #250 counts: "6 with twins"; find them with
`grep -l "Shadowing\|<<.*>>" ` among the stdlib fixtures and journal the list); `Cluster.java:310-320,387-392`;
`tests/oracle/svg-conformance/state-style.authored.test.ts` (the gate shape to copy).

**Do:**
1. `tests/fixtures/description-style/`: upstream's fixtures verbatim (front matter kept, the stereogroup precedent),
   plus probes: a `<style>` stereotype tag with `Shadowing true` and with `Shadowing false` on a package, on a node
   cluster and on a leaf component; `Shadowing 0`/`3` numeric; a stereotyped link with `LineColor`, `LineThickness`,
   `FontColor`; a cluster title `FontStyle`; a leaf `RoundCorner` under a tag. Each oracle from
   `scripts/oracle-render.sh` (absolute out dir); delete `svek-N.dot`; grep the oracles for a jar error page (none).
2. `tests/oracle/svg-conformance/description-style.authored.test.ts`: `ZERO` and `OPEN` lists as the state gate; every
   red row `OPEN` with today's `maxDiffs` and a true reason.
3. Measure with `measure.mts` and journal each row's count. Planning counts: `archimate_deployment` 9,
   `azure_simple` 4, `Archimate-Elements` 864 (if the large row's residual is not #250's, pin it OPEN with its first
   path and name the owning issue or file one under the filing rules).

## Acceptance
- Given the fixtures, when the gate runs, then every row is ZERO or OPEN at its measured count, and the planning counts
  reproduce.
- Given the oracles, then none is a jar error page.

Observability: N/A. Rollback: Reversible.
