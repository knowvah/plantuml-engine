# xdot for diagrams that ELK lays out (#447)

## Observation: ELK's drawing has no groups, so it names what it draws
- **Context**: Adding `!pragma layout elk` to the xdot export.
- **Finding**: The jar's `MyElkDrawing` puts no `<g>` around an element or a link. `MyElkDrawing.ts` calls
  `startElement` and `MyElkEdge.ts` calls `startLink`, which the SVG graphic does not have. An adapter's entity id is
  the entity's uid; its link ids are its own (`link0`), so `ElkDiagramAdapter.getLinkUid` gives the uid.
- **Impact**: Three engines need nothing else. A new engine on the ELK maker gets xdot from `titledXdotPicture`.
- **Confidence**: High

## Observation: a description geometry from ELK has no nodes
- **Context**: `description-xdot.ts` reads the boxes from `DescriptionGeometry.nodes`.
- **Finding**: Under ELK `nodes` is empty (`DescriptionGeometry.elk`), so `withDrawnContent` reads the elements from a
  recording of the drawing (`recordedContent`, `titled-xdot-picture.ts`), as the titled engines do.
- **Impact**: The dot path of the description engine is unchanged.
- **Confidence**: High

## Observation: three fixtures say something else under ELK
- **Context**: Comparing each ELK fixture with itself without the pragma.
- **Finding**: ELK draws an element that `hide` hides (two fixtures), and the ELK maker reads a legacy activity's
  links before the simplifier folds one (`activity-legacy/layout.ts`). The xdot shows what our SVG shows.
- **Impact**: `OTHER_CONTENT` in `elk-xdot-fixtures.test.ts` names them.
- **Confidence**: High
