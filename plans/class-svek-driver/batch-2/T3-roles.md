# T3: role labels

**Gaps:** 8 and 11.

**Upstream (pin):** `svek/RoleLabels.java:67-300` (whole file); `svek/SvekEdge.java:326-349` (texts), `:367-384`
(`reserveRoomForRoles`, `marginsForRole`), `:1005-1035` (which label draws), `:1080-1098` (`drawRoleLabel`,
`getNodeAreas`); `svek/GraphvizImageBuilder.java:250-280` (where the reservation runs).

**Writes:** `src/core/svek/{RoleLabels,GraphvizImageBuilder,svek-edge-texts,svek-edge-input,SvekEdge}.ts`, a kebab-case
sibling if one overflows, `tests/helpers/class-core-dot.ts` (new), tests in `tests/unit/core/svek/`.

**Read:** `src/diagrams/class/{class-role-margins,class-edge-role-label-anchor,class-role-label-box}.ts`;
`src/diagrams/class/class-elk-text.ts` (a caller of `createRoleBlock`); `src/core/abel/Entity.ts` (`ensureMargins`).

## Steps

1. `RoleLabels#create` returns a creole block with its visibility icon; `createRoleBlock` is plain data today. Keep the
   ELK callers' results equal.
2. `reserveRoomForRoles` runs over every link before the first `SvekEdge` is built. Replace the throw.
3. When an end has a quantifier and a role, draw both: the role through `getPosition` against the path's samples and the
   two nodes' areas. `DotPath#sample()` is not ported: port it, since T6 needs it too.

**Interface output (T6):** `DotPath#sample(): XPoint2D[]`, the points of `DotPath.java:134`.

## Acceptance
- Given the 3 inputs of gap 8, when the spike runs, then all are EQUAL.
- Given `A "1 +role" --> B`-style links with a quantifier and a role at one end, then the role's position equals the
  jar's (an oracle of a new probe).
- Given a role `+name`, then its block is as wide as class's own on the same input, icon included.
- Given all five engines, then the snapshot shows 0 diffs.

Observability: N/A. Rollback: Reversible.
