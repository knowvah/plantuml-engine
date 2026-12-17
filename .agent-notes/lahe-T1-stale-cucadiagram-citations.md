## Observation: hnh gate cites pre-move CucaDiagram.java line numbers
- **Context**: lahe T1 (#276), adding rows to `tests/oracle/svg-conformance/hidden-note-host.authored.test.ts`.
- **Finding**: On upstream `1b659af4ec8`, `net/atmp/CucaDiagram.java` has `#isHidden(Entity)` at `:789-805`,
  `#isRemoved` at `:807-823` (its note delegation at `:811-813`), and `#isNoteWithSingleLinkAttachedTo` at `:846-866`
  (the `LeafType.NOTE` test at `:847-848`). Older citations sit 11 lines early (written 2026-11-23 against an older
  checkout): `:778-794` → `:789-805`, `:796-812` → `:807-823`, `:800-802` → `:811-813`, `:835-853` → `:846-866`,
  `:836-837` → `:847-848`. The lahe comment (gate line 146) cites the current lines.
  - In the gate: lines 5 and 98 and 126 (`:778-794`), 50 (`:796-812`), 68 and 73 (`:836-837`), 119 (`:800-802`).
  - Outside the gate, citing the same three methods: `src/core/cucadiagram/CucaDiagram.ts:182,197,228`,
    `src/diagrams/class/note-hidden.ts:10,12,18`, `src/diagrams/class/note-layout-types.ts:58`,
    `src/diagrams/class/renderer-leaf.ts:169`, `src/diagrams/class/renderer-note-dispatch.ts:76`,
    `src/diagrams/class/renderer.ts:203`, `src/diagrams/state/state-directives.ts:8`,
    `tests/helpers/description-visibility.ts:1`, `tests/oracle/svg-conformance/class-comment-bytes.authored.test.ts:58`,
    `tests/oracle/svg-conformance/component-node-label.authored.test.ts:11`,
    `tests/oracle/svg-conformance/state-node-label.authored.test.ts:82`, `tests/unit/class/class-hide-core.test.ts:6`,
    `tests/unit/class/hidden-note-draw.test.ts:3,5`, `tests/unit/description/hidden-note-delegation.test.ts:3`,
    `tests/unit/state/hidden-note-delegation.test.ts:3`.
  - Recipe: `git grep -n 'CucaDiagram.java:\(77[89]\|78[0-9]\|79[0-9]\|80[0-9]\|81[0-2]\|83[5-9]\)' -- src tests`,
    then open each hit against the Java. The `:808-819` hits (`preprocessor.ts`, `style-generation.ts`,
    `theme-graph-colors-b.ts`, `class-classifier-ast.ts`) cite the style-builder method, not these three: check them
    separately. `src/core/cucadiagram/CucaDiagram.ts` cites the whole class, so its other `@see` lines likely carry
    the same offset.
- **Impact**: a reader following those citations lands 11 lines early. Re-cite them in one pass, which needs a
  `src/` write, so it belongs to its own task rather than a test-only mission.
- **Confidence**: High (the three method spans, read on `1b659af4ec8`); Medium for the `CucaDiagram.ts` whole-class offset.
