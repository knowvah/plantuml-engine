# State drawn by core (#436), 2026-12-29

State's layout is now the text block of `CucaDiagramFileMakerSvek` and its render is
`core/titled-text-block-export.ts#exportTitledTextBlock`. Commits `a4d7a4028`, `f30a2a56f`, `0801003b0`, `57d091c2e`.
Upstream paths below are under `src/main/java/net/sourceforge/plantuml/`.

## Observation: the conformance comparator does not see a truncated root size

- **Context**: comparing the tree before and after the switch with `compareSvg` over 5,948 corpus fixtures and 2,222
  sources the state tests parse.
- **Finding**: both comparisons reported no change, yet a scaled document without chrome wrote `height="468px"` where
  the jar writes `height="468.75px"`. The comparator allows a root `width` and `height` a tolerance. The export read
  the size off the `viewBox`, which `finalizeRootAttributes` truncates (`klimt/drawing/svg/SvgGraphics.java:845-858`).
  The formatted attribute does not give the truncated one back either: 610 x 1.4 is 853.9999999999999, so `style` and
  `viewBox` say 853 and `height` says 854. Chen EER and legacy activity had the defect before the switch.
- **Impact**: fixed with a port-only `SvgGraphicsCore#getScaledCanvas`; pinned exactly by
  `tests/unit/core/titled-text-block-export.test.ts`. A change to an export path needs a byte comparison beside the
  comparator: element strings shared with the jar's SVG, per fixture, before and after.
- **Confidence**: High

## Observation: what the shared export lacked

- **Context**: state's first renders through the export Chen EER and legacy activity already used.
- **Finding**: three parts of `core/TextBlockExporter.java` and `core/DiagramChromeFactory.java` were not mirrored, and
  the two engines on the export drew them wrong against the jar:
  - `maybeDrawBorder` (`TextBlockExporter.java:326-343`): no `diagramBorder` was drawn (1 diff on each engine);
  - under a `mainframe` the frame goes around the raw svek block and `calculateDimension` is never asked of it
    (`DiagramChromeFactory.java:298-304`, `klimt/shape/BigFrame.java:81, 89`): 56 and 52 diffs;
  - the root size above.
- **Impact**: all fixed in `0801003b0`, with jar fixtures under `tests/fixtures/class-scale-export/engines/`
  (`chen-*`, `legacy-activity-*`).
- **Confidence**: High

## Observation: core gaps the state renderer had been covering

- **Context**: rows that failed once state stopped drawing for itself.
- **Finding**:
  - `SvekResult#drawAll` did not draw a cluster's kermor notes, which `Cluster#drawU` draws first
    (`svek/Cluster.java:315-320`); state's renderer called the helper itself.
  - `entity-state-description.ts` read the hyperlink underline from the skinparam; upstream reads the style
    (`klimt/font/FontConfiguration.java:208-221`). The same helper serves `AbstractEntityImageBorder` and
    `EntityImageLollipopInterface`.
  - `parseState` built the diagram with an empty `PreprocessingArtifact` and without `CommandSkinParam`'s deprecation
    warnings (`command/CommandSkinParam.java:94-103`), so `!option handwritten` and the `skinparam handwritten` banner
    never reached the export. `state.sketchy` of the caller-theme rows went from 24 diffs to 0.
- **Impact**: fixed in `0801003b0`. `#402` (handwritten) no longer lists state.
- **Confidence**: High

## Observation: every engine on the driver read its pass in the jar's frame

- **Context**: the architecture test that listed the suppliers of the `svekFrame` seam.
- **Finding**: the frame shifted to the origin existed for state's read-back. With that gone, state, Chen EER and
  legacy activity needed the jar's frame too (a mainframe is drawn in it), so all five engines set the seam. It was a
  constant.
- **Impact**: retired in `57d091c2e`, with `DotStringFactory#getOriginShift`, `SvekResult`'s origin and frame
  correction and the shift a link constraint carried. `layoutGraph` keeps its shifting default for
  `git/SmetanaForGit.ts`, its one caller outside the driver. A test that reads an unmoved pass asserts svek-frame
  coordinates: the oracle's position plus what `moveDelta(6 - min)` takes off (`svek/SvekResult.java:130`).
- **Confidence**: High

## Observation: how the tests of the retired layer were handled

- **Context**: 44 test files imported one of the 47 deleted modules.
- **Finding**: each test was kept unless it named a deleted symbol. `tests/helpers/state-layout-capture.ts` now reads
  the core pass, so the DOT-structure tests stayed. About 460 tests went. Of the 2,222 distinct sources the old tests
  parsed, 71 were no longer rendered by any test; each is a `unit-NN` row of `tests/fixtures/state-core-draw/` with its
  jar SVG, and all 71 draw with 0 diffs.
- **Impact**: a later retirement can repeat the method: capture the sources parsed before and after, and author jar
  rows for the difference.
- **Confidence**: High

## Observation: a svek block moves each time it is walked, so the export's walks are counted

- **Context**: comparing a state diagram's drawing on two backends; a composite with an exit point and a title
  wider than its content sat at a different x on each.
- **Finding**: `Cluster#drawU` refits the frame onto its border points on every walk (`svek/Cluster.java:342`),
  and `FrontierCalculator#ensureMinWidth` reads the box the last refit left (`svek/FrontierCalculator.java:154-167`),
  so each walk halves the remaining shift instead of repeating it. Where the frame is drawn depends on how many
  walks came before. The jar: one draw (`core/TextBlockExporter.java:288`) after the pass's own ink walk
  (`svek/SvekResult.java:127-131`); under a mainframe three more walks first, for the width, the height and the
  delta (`klimt/shape/BigFrame.java:80, 88`, `core/DiagramChromeFactory.java:337`). The shared export drew a
  chromed block twice (once to read the shell fields and the defs) and measured a mainframe on one walk.
- **Impact**: nothing may draw a `SvekResult` to learn something else; the export now takes the body's defs from
  the one draw (`RenderFragment.drawBodyAt`) and carries the mainframe's extent apart from its delta ink
  (`RenderFragment.frameExtent`). No corpus fixture has the combination: 5,884 fixtures were byte-identical across
  the fix, so `tests/fixtures/state-core-draw/exit-point-refit-*` are the only rows that pin it. The twelve
  engines with a copy of the export, and the sprite listing, still draw twice; none of them imports `SvekResult`
  or `GraphvizImageBuilder`.
- **Confidence**: High (refits traced per walk; four jar oracles at 0 diffs).

## Observation: description and class measured a mainframe on one walk too

- **Context**: checking whether the walk count above was particular to state.
- **Finding**: a component with a port and a name wider than its content was 1.15 off the jar under `mainframe`
  (5 diffs), and right without one or under a title alone: in a description diagram, and in a class diagram that
  mixes one in (`allowmixing`). `description-svek-pass.ts#placePass` and `class-svek-pass.ts#placedPass` walked
  the body once where the jar walks it three times before the draw. On `main` since each pass moved to the
  driver; no corpus fixture has the combination (3,562 fixtures of the svek types byte-identical across the fix).
- **Impact**: both passes now walk three times; description hands the extent over apart from the delta ink
  (`tests/fixtures/description-port-refit/`, `tests/fixtures/class-svek/mixed-port-refit-mainframe`).
  An entity is off the `NORMAL` position only as a `portin`, a `portout` or a state with a position stereotype
  (`abel/Entity.java:332-348`), so these three engines are the ones a refit reaches.
- **Confidence**: High (four jar oracles at 0 diffs; the class case was first assumed away and then probed).

## Observation: a mainframe has no shadow under `skinparam shadowing true`

- **Context**: authoring a state fixture with a mainframe and shadows.
- **Finding**: `BigFrame#drawU` gives its rectangle the style's shadow (`klimt/shape/BigFrame.java:101`); the jar
  writes `filter="url(#…)"` on the frame's rect. Ours writes none. Same one difference for class, sequence,
  mindmap and state, so it is `annotations/chrome-mainframe.ts`, not an engine. Sequence also comes out 6 short
  in width and height, which is the shadow's reach.
- **Impact**: a chrome fix of its own; not part of #436.
- **Confidence**: High (jar-rendered for the four types).

## Observation: what is left

- **Context**: reading what `src` still holds after the retirement.
- **Finding**:
  - `StateDiagramAST` is read by `src` for one member, `diagram`. The rest (`ast.ts`, `state-ast-from-diagram.ts`,
    `state-records.ts`, `state-scopes.ts`) is a projection only tests assert on: 46 test files import `ast`.
  - Class and description still supply `leafImageOf` and `minMaxOf` (`svek-driver-seams.ts`).
  - Board, wire, chart, ebnf, bpm, timing, regex and nwdiag each carry their own copy of the text-block export.
  - State has no ELK maker: `!pragma layout elk` on a state diagram is not routed.
  - `DotStringFactory#getLayoutResult` has one reader, a test.
- **Impact**: each is a candidate for its own change; none is part of #436.
- **Confidence**: High for the first four (grep over `src` and `tests`), Medium for the ELK routing (not rendered).
