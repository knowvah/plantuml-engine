# T8: a composite reads its own style (#244)

**Writes:** `src/diagrams/state/state-composite-pass.ts` (its `*ByStereo` readers), `state-composite-cluster.ts`,
`state-composite-sizing.ts`, `state-composite-geo.ts`, `renderer-composite-box.ts`, `renderer-composite-title.ts`,
`renderer-frame-cluster.ts`, tests.

## Steps

1. Read `Cluster.java` (`getDefaultStyleDefinition` `:288-298`, and where the cluster reads its style for the border,
   back colour, round corner and title), `ClusterHeader.java` (title font), and `Entity.java:614-625` (a composite's
   description: `description` zone, size 14).
2. Read the composite's style through `Cluster.getDefaultStyleDefinition('stateDiagram', …)` with the entity's
   stereotype; the description through `getStyleStateDescription`. Replace `state-composite-cluster.ts:269-274`'s
   header font for the description. D4 for every moved read.
3. Do not port `ClusterHeader`'s drawing (#302). `state-composite-description-block.ts` keeps its one allowed fork
   (`tests/architecture/cuca-model-state.test.ts`).

## Acceptance

- Given the #244 composite probe, then it renders at 0 diffs and is pinned `ZERO`.
- Given `skinparam stateBackgroundColor<<x>>` on a composite in the corpus (`grep -l "stateBackgroundColor<<"
  test-results/dot-cache/state/*/in.puml`), then each such row keeps its verdict.
- Given the DOT-parity gates, then each stays EQUAL.

Observability: N/A. Rollback: Reversible.
