# T10: draw a `map` leaf

**Context.** T12 makes `map` reachable. Layout needs a kind for it. The jar draws it with `EntityImageMap`
(`svek/GeneralImageBuilder.java`, `LeafType.MAP`).

**Task.** Give `StateKind` a `'map'`. Size and draw the leaf through core `src/core/svek/image/EntityImageMap.ts`, with
its parameters resolved from the theme and the entity's style builder the way
`src/diagrams/description/description-entity-image.ts:124` (`mapImageFor`) does, and the content carried on the geometry
the way `'transitionLabel'` is (`state-leaf-content.ts`, `state-transition-label-node.ts`, `renderer.ts`,
`layout-ink-extent.ts`). `state-ast-from-diagram.ts` projects a `LeafType.MAP` entity to it. A row link leaves from its
port (`EntityImageMap#getPorts`, `Link#setPortMembers`): see how the core svek driver takes ports for description, and D6
for the one part that may move to #303.

**Write-set:** `src/diagrams/state/{ast,state-sizing,state-leaf-content,state-geo-types,layout-ink-extent,renderer,state-ast-from-diagram}.ts`,
`src/diagrams/state/renderer-map.ts` (new), `tests/unit/state/state-map-leaf.test.ts`.
**Read-set:** `src/diagrams/description/{description-entity-image,description-leaf-image,description-entity-style}.ts`,
`src/core/svek/image/EntityImageMap.ts`, the `clst-map-*` fixtures and oracles.

**Decisions:** D6. **Interface inputs:** T5's MAP leaf (`Entity` with a `BodierMap`).

**Acceptance.** Build the `StateDiagram` with T5's and T7's commands and project it.
- Given `state A`, `map M` with rows `a => b` and `c => d`, and `A --> M`, when it is laid out and drawn, then it has 0
  `compareSvg` diffs against `clst-map.svg`.
- Given the same map inside a composite, then 0 diffs against its oracle.
- Given `<<s>> #pink ##[dashed]red`, then stereotype, fill and border match the oracle.
- Given every existing state unit and oracle test, then none changes.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
