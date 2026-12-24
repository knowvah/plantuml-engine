> **Superseded (2026-12-23, #350):** every copy of `lazyAtomOps` is gone. `src/core/klimt/creole/lazy-atom-ops.ts` is the only one, and all thirteen engines match the jar.

## Observation: thirteen skin params drop `AtomOps.isDrawable`
- **Context**: comparing a cluster title `QRM\n<$nosuch>` between core and the jar (`unknown/vomaka-65-nalo536`).
- **Finding**: upstream adds no atom for a sprite no registry holds (`StripeSimple.java:228-236`), so a line of nothing
  else is one space and keeps its height (`:122-127`). `SheetBlock1#drawableAtoms` asks `AtomOps.isDrawable`.
  `chromeAtomOps` now answers it and `CucaSkinParam`'s `lazyAtomOps` forwards it. The copies of `lazyAtomOps` in
  `activity-legacy`, `board`, `chart`, `cheneer`, `ebnf`, `files`, `gantt`, `mindmap`, `nwdiag`, `packetdiag`, `timing`,
  `wbs` and `wire` do not, so those engines give such a line no height.
- **Impact**: one shared `lazyAtomOps` in core would fix all thirteen. Filed as #350.
- **Confidence**: High; six of the thirteen were rendered against the jar.

## Observation: a group's stereotype is the simple build, a leaf's the complex one
- **Context**: `<<$sprite>>` on a container.
- **Finding**: `CommandPackageWithUSymbol.java:214` calls `Stereotype.build(text, false)`, so an unknown sprite's label is
  drawn (`«$nosuch»`, jar-verified); `CommandCreateElementFull.java:334` uses the complex build, whose label is empty.
- **Impact**: the same written stereotype gives a group one line more than a leaf when the sprite is missing.
- **Confidence**: High

## Observation: the five-engine snapshot does not see a change in `src/core/annotations`
- **Context**: T10 gave `chromeAtomOps` an `isDrawable`. The snapshot over the five cuca engines had 0 diffs; `npm test`
  then failed in sequence, activity and state chrome tests.
- **Finding**: every engine's title, caption and legend, and all sequence text, go through `chromeAtomOps`. An atom is
  dropped only when its sprite is unknown (`StripeSimple.java:228-236`), never because it has no size: a 1x1 sprite is
  drawn.
- **Impact**: after an edit there, run the sequence and activity units and `tests/oracle/svg-conformance/render-fixture-*`.
- **Confidence**: High
