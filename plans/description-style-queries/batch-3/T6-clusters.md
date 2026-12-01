# T6: clusters and their headers (#250)

**Read first:** `Cluster.java:300-400` (`drawU`: `style.getShadowing()` at `:316-317`, LineColor after
`group.getColors()` LINE, RoundCorner and `strictUmlStyle`, DiagonalCorner, back colour, stroke; `getStyle` at
`:387-392`), `ClusterHeader.java:110-230`, `ClusterDecoration.java` (how the shadow is drawn); the decisions.md
inventory "Clusters" row; `.agent-notes/ssq-T7.md` and ssq journal 33-34 (the state cluster move and what it left).

**Do:**
1. Red: the #250 rows from T3 (`archimate_deployment`, `azure_simple`, the twins, the `Shadowing true`/`false`
   probes) are the failing tests; add a probe for any other cluster read you move (tag `RoundCorner`, `LineColor` with
   an inline `#line:` colour, title `FontStyle`, stereotype alignment).
2. Green: `buildStyleDefaults`/`buildHeader`/`clusterBackground`/`clusterBorder` read `Cluster#getStyle` and
   `ClusterHeader`'s styles from T4, with the group's `Colors` first where upstream reads them first. Shadowing comes
   from the cluster style (`Cluster.java:316-317`), so the SVG gains the shadow filter `<defs>` the jar draws. Do not
   add a `shadowing` case to `collectTagStyle`: the theme tier is what this mission retires.
3. Caller tier (D4): today a caller theme reaches the cluster fill and border; pass the full pre-dsq expression
   (`elements[...]`, `packageBackground`, `rootElementBackground`) as the caller value, and keep the
   `elementsReplaced` answer (#312).
4. ELK adapter: its cluster calls follow the new signatures.
5. Measure: snapshot, gate, svg-conformance whole, `tests/unit/description`, and the ELK tests.

## Acceptance
- Given `archimate_deployment` and `azure_simple` (and their twins), then each renders with 0 diffs against its oracle.
- Given a package with a `<style>` tag `Shadowing true`, then its path carries the jar's shadow filter; with
  `Shadowing false`, none.
- Given the snapshot, then caller modes move only on rows mode 1 moved.

Observability: N/A. Rollback: Reversible.
