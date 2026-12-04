# T7: `GraphvizImageBuilder`

**Upstream:** `svek/GraphvizImageBuilder.java` (471). **Writes:** `src/core/svek/GraphvizImageBuilder.ts` (+ siblings),
`tests/unit/core/svek/GraphvizImageBuilder.test.ts`.

## Steps

1. Constructor (`:104-114`), `getDefaultStyleDefinitionArrow`, `getStyleArrowCardinality` (`:116-130`), `isOpalisable`
   (`:132-147`), the empty-image inner class (`:150-200`, `EntityImageSimpleEmpty`), `getBackcolor`.
2. `buildImage` (`:207-320`): the empty and degenerated exits (core `EntityImageDegenerated`), `printGroups(root)`,
   `printEntities(getUnpackagedEntities())`, one `SvekEdge` per link of `getLinks()` that both ends reach, the label
   font (`:234-235`), the opale fold (`onlyOneLink` `:335-348`, `isOpalisable`), `getSvg`, `solve`, the `SvekResult`.
3. `printEntities`/`printEntity`/`printEntityInternal` (`:368-402`) through core `GeneralImageBuilder` (D6);
   `getMaxWidth` (`:404-417`); `getUnpackagedEntities` (`:419-426`); `printGroups`/`printGroup` (`:428-456`): a
   group's own leaves first, then its sub-groups (`:440-442`), an empty package muted to `EMPTY_PACKAGE` (`:425-427`).
4. `isSvekTrace`, `extractGraphvizVersion`, `error` (`:321-366`): no executor or trace file here; journal each as read
   and either port its observable answer or record it unreachable.
5. `getWarningOrError` (`:458-470`).

## Acceptance

- Given each legacy activity golden, when the core builder runs over the simplified diagram, then the `DotInputGraph`
  and the solved geometry equal what `layoutActivityLegacy` produces today.
- Given `package P { }` beside leaf `n` inside group `G` (a hand-built core diagram), then `printGroup(G)` emits `n`
  before `P`'s `EMPTY_PACKAGE` node (`GraphvizImageBuilder.java:440-442`; the mechanism of #278).
- Given a diagram with one leaf and no link, then `buildImage` returns an `EntityImageDegenerated` and calls no layout.
- Given a note linked to exactly one entity under `isOpalisable`, then the note is folded into that entity's image and
  emits no DOT node.

Observability: N/A. Rollback: Reversible.
