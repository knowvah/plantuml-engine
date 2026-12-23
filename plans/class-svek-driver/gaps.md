# Gaps: what the core driver answers differently for class

Measured 2026-12-22 on `ebdeed9bb` with `measurements/spike-core-dot.mts`: the core driver fed with class's parsed
diagram, against class's own `DotInputGraph` (`compareStructural`) and solved layout (node boxes, splines). 2,526 inputs:
class and object goldens, cache, fixtures. The spike sizes each leaf from class's own DOT node.

Totals: 1,570 EQUAL; 684 no graph (degenerate); 102 not laid out as class (error pages, ELK, embedded only); 170 below.

## What the graph shows

| # | Gap | Inputs | Example | Java (pin) | Task |
|---|---|---|---|---|---|
| 1 | Cluster title: the display is the full id where upstream shows the quark's name | most of 54 | `cocube-46-tusu692` (`foo1.foo2.foo3` against `foo3`) | `CommandPackage.java:204-212`, `CommandNamespace.java:116-122` | T10 |
| 2 | Cluster title: a sprite or a stereotype has another size, as `createClassDiagram` gives the skin param an empty sprite registry (`ClassDiagram.ts:334`) | rest of 54 | `usymbol-group-scale/scale-sprite-stereo` | `ClusterHeader.java:182-200` | T8 |
| 3 | `unported: Kal` | 35 | `baneru-00-kuro607`, `camuna-58-veca254` | `SvekEdge.java:241-246`, `Kal.java:60-240` | T4 |
| 4 | `left to right direction` never reaches the core skin param | 22 | `niduni-65-bujo175` | `CommandRankDir.java#executeArg` | T8 |
| 5 | Label size: `ok >` is never handed over as an arrow; sprites and emoji in a label; a note on a link | 21 | `lojepe-37-liri985`, `emoji-edge-artwork/class-edge-emoji` (#199: core is right) | `CommandLinkClass.java:351-375`, `CommandFactoryNoteOnLink.java` | T8, T9 |
| 6 | `unported: ClusterHeader visibility modifier` | 5 | `class-2846/correct_code` | `ClusterHeader.java:131` | T5 |
| 7 | `unported: ClusterHeader legend` | 4 | `sijoba-16-rari847` | `ClusterHeader.java:173-179` | T5 |
| 8 | `unported: SvekEdge#reserveRoomForRoles` | 3 | `nenexe-35-zere033`, `mugobo-34-fede498`, `class-style/p_link_roles` | `SvekEdge.java:367-384`, `GraphvizImageBuilder.java:260` | T3 |
| 9 | `portin`/`portout` in a package: the entity lacks its position | 2 | `bonaco-71-xefu608`, `class-style/p_port_style` | `EntityPosition.java`, `ClusterDotString.java` | T10 |
| 10 | A lone hexagon gives no graph: the entity's `USymbol` is unset | 1 | `xagomi-49-caki729` | `GraphvizImageBuilder.java:225` (`getDegeneratedImage`) | T10 |

One input (`class-style/m255_adaml_example`) shows gaps 1 or 2 and 5 together. It is counted in the 54 and not in the 21.

**Not gaps, left open by the spike's design** (T11's adapter answers them):
- 18 inputs throw `no own node for a … leaf`: one degenerate leaf that embeds a diagram, so class's only graph is the
  embedded one.
- 4 `newpage` inputs (`racujo-01`, `bufogi-69`, `gevuci-69`, `class-style/p_newpage`) are not compared.
- 1 input has no diagram (`zuvila-56-nuda425`).

## What the graph cannot show: the drawing half

| # | Core lacks | Class's copy today | Java (pin) | Task |
|---|---|---|---|---|
| 11 | `RoleLabels#create`: the creole block with its visibility icon. A role **and** a quantifier at one end: core draws one of them | `class-edge-role-label-anchor.ts`, `class-role-label-box.ts` | `SvekEdge.java:344-349, 1013-1035, 1080-1098`, `RoleLabels.java` | T3 |
| 12 | `Kal` draw, overlap and line-end move (`SvekNode#fixOverlap` throws, `SvekResult#computeKal` skips lines) | `class-kal.ts`, `class-kal-overlap.ts`, `class-svek-pass0.ts` | `SvekEdge.java:1066-1070, 1100-1108, 1377-1384`, `SvekNode.java:450-470`, `LineOfSegments.java` | T4 |
| 13 | `LinkConstraint#drawMe`, and its anchor in `SvekEdge#drawU` | `class-edge-constraint.ts` | `SvekEdge.java:1045-1064, 1112-1123`, `LinkConstraint.java:70-110` | T6 |
| 14 | `!pragma EDGE_CORNER_RADIUS`: no caller of the pragma key | none found: check the jar with a probe | `SvekEdge.java:962-967`, `DotPath#muteToRoundOrthogonalPaths` | T6 |
| 15 | `SvekNode#addImpact` has no caller: a half lollipop's angle | `renderer-assoc-lollipop.ts` | `SvekEdge.java:766-770` | T6 |
| 16 | `solveLine` trusts the spline's direction and leaves out upstream's reversal | none | `SvekEdge.java:690-707` | T6 |
| 17 | `sameClassWidth` | `class-dot-width-floors.ts` | `GraphvizImageBuilder.java:424-445` | T7 |
| 18 | `EntityImageProtected`, `Untranslated`, `Neighborhood#drawU` | `class-edge-group-inheritance.ts`, `renderer-group.ts` | `SvekResult.java:87-88`, `EntityImageProtected.java:61-88`, `Neighborhood.java` | T7 |
| 19 | KERMOR notes are ready in core, but class's pragma rule defines only `useintermediatepackages` | none (`class-command-directives.ts`) | `CommandPragma.java`, `CommandFactoryNoteOnEntity.java:337-340` | T10 |
