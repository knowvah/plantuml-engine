# T10a: non-autarkic composites as core clusters

**Upstream:** `GraphvizImageBuilder.java:424-451` (`printGroups`, `printGroup`), `svek/ClusterManager.java`,
`svek/Cluster.java` (`setPosition`, `manageEntryExitPoint` `:410-436`, `moveDelta` `:127-144`),
`DotStringFactory.java:393-466`, `abel/Entity.java:690-715` (`isAutarkic`).

**Writes:** `src/diagrams/state/layout.ts`, `src/diagrams/state/state-svek-geometry.ts` (cluster boxes, titles,
entry/exit border points); retire `state-composite-drawn-rects.ts`. The `rectangleArea` reassignment is
`Cluster#manageEntryExitPoint` in core `cluster-layout.ts`/`FrontierCalculator.ts`: port it there if it is missing,
with `Cluster.java:410-436`. Also retire the layout half of `state-composite-cluster.ts`. Its drawing half, and
`ClusterHeader`'s `STATE` signature, stay in state (#302).

## Steps

1. A composite that is not autarkic (`Entity#isAutarkic` false: it has a link crossing its border, or an entry/exit
   point) is printed by `printGroup` as a cluster of the current pass. `zaent` anchors and special points come from
   `ClusterLayout#getSpecialPointId` (sdc T3/T6), not from state's `resolveEndpoint`.
2. Border points (`EntityPosition` ≠ `NORMAL`) are `EntityImageStateBorder` upstream. Size them through the D2 seam
   (T2 section 2), with the `RECTANGLE_PORT`/shield shapes `SvekNode#appendShape` writes.
3. Survey gap G3: core `GraphvizImageBuilder#printGroup` throws for a non-PACKAGE group, and `ClusterHeader`'s STATE
   signature is unported (#302). Give a STATE group its header size (state's `measureClusterTitle`) without porting the
   header's drawing.
4. `StateGeometry` clusters come from `ClusterLayout` (the box after `manageEntryExitPoint`, the title position).

## Acceptance
- Given every state golden whose composites are all non-autarkic, then `state-dot-parity` stays EQUAL, sizes within
  their pins.
- Given those snapshot inputs, then `jar-ward.mts` exits 0, and no conformant row is lost.
- Given a composite with an entry and an exit point, then the drawn cluster rectangle equals the base's (the
  `manageEntryExitPoint` widening).

Observability: N/A. Rollback: Reversible.
