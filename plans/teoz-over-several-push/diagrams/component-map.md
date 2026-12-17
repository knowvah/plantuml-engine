# Component map — what T1 and T2 touch

The row solve's modules and the data each hands the next. Arrows marked T1/T2 are new; the rest exist today.
Rendered through the jar (`scripts/oracle-render.sh`) at planning: parses, no error page.

```plantuml
@startuml
component "sequence-layout-participants.ts\ncomputeParticipantLayout" as layout
component "sequence-layout-participant-constraints.ts\nscanMessageLabels, Scan, Anchor" as scan
component "sequence-layout-parallel-disjoint.ts\nparallelDisjoint, disjoint" as disjoint
component "sequence-note-width.ts\nnoteTileFootprint" as foot
component "sequence-real-force.ts\nsolveParticipantRow, anchorReal" as force
component "sequence-real-line.ts\nmiddle, RealMiddle2" as line
component "sequence-tile-margins.ts\naddTileMargins" as margins
layout --> scan : head widths (T1, new)
layout --> margins : head widths
scan --> disjoint : Scan with pre-solve posB
disjoint --> foot : lone note or / group
foot --> disjoint : mins and maxs, M anchors (T1, T2)
scan --> force : DisjointConstraint
force --> line : middle(posC1, posC2) for an M anchor
margins ..> scan : shares the pre-solve posB helper
@enduml
```
