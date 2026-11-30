## Observation: zinano-86-zeke427 is a signed accepted divergence that no longer diverges
- **Context**: ssq T4 ported `CommandCreateState.java:236-238` (a border point at the root is the command's error).
- **Finding**: `unknown/zinano-86-zeke427` (`state myExit <<exitpoint>>` alone) was a "jar errors, we draw" row signed in
  `oracle/accepted-divergences.json` (#143, ruling 2026-11-04). We now error like the jar and draw the same
  Welcome-preamble error page (measure.mts 4 diffs, the version line). The signed entry is stale but harmless (it
  "declares, does not special-case"); the `ogc-T4c` ledger still says known-misroute.
- **Impact**: A maintainer may drop the stale accepted entry; nothing reads it as a gate.
- **Confidence**: High

## Observation: the state AST keeps `stereotype` (first label) beside `stereogroup` (whole group)
- **Context**: ssq T4 (#243) moved the declaration grammar onto `Stereogroup.optionalStereogroup`.
- **Finding**: ~50 state readers use `State.stereotype` as one lowercased label (kind, `*ByStereo` maps, sdlreceive,
  OO symbol, port position). T4 keeps it as the first label's inner text and adds `State.stereogroup` for the entity.
  State never draws stereotype text, so multi-label groups only affect style lookups, which T5-T9 move onto
  `entity.getStereotype()`.
- **Impact**: When the last `State.stereotype` reader moves to the entity, drop the field.
- **Confidence**: High
