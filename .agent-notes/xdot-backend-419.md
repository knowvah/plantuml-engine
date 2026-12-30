# xdot-backend-419: what the xdot backend found in the SVG backend

Found while writing `src/core/klimt/drawing/xdot/` (#419, ADR-004). Each is a fact about existing code that the
next xdot task (#420 export API, #423 packages, #425 images) depends on.

## Observation: a `UPath` never holds a quadratic curve or a close from its own methods
- **Context**: Writing the xdot path driver against `SvgGraphics#renderPathSegment`.
- **Finding**: `UPath#quadTo` stores a cubic segment whose two control points are the quadratic control point
  (`src/core/klimt/shape/UPath.ts`, as `UPath.java#quadTo`), and `UPath#closePath` is empty (`UPath.java#closePath`).
  `SEG_QUADTO` and `SEG_CLOSE` reach a backend only through `UPath#add`. The SVG writes nothing for `SEG_CLOSE`, so a
  path is closed only if its last line returns to its start.
- **Impact**: A filled `UPath` is usually an open outline. SVG fills it as closed and strokes only what was drawn; the
  xdot backend keeps that (`XdotGraphics#outline`), so do not "close" outlines when lowering.
- **Confidence**: High

## Observation: the `<g>` of a group does not carry every key of the group
- **Context**: Naming an xdot layer and its SVG `<g>` alike in the comparison (`tests/helpers/xdot-marks.ts`).
- **Finding**: `XmlDocument#applyGroupAttribute` (`src/core/klimt/drawing/svg/xml-writer.ts`) renames and drops keys:
  an entity group `{CLASS, ID: entity_A, DATA_ENTITY: A, DATA_QUALIFIED_NAME, DATA_UID: ent0002}` is written as
  `<g class="entity" data-qualified-name="Pk.A" id="ent0002">`. An `XdotLayer#group` holds the full `UGroup#asMap()`.
- **Impact**: Join layers to entities, clusters and links on the map (`DATA_UID`, `DATA_ENTITY_1_UID`,
  `DATA_ENTITY_2_UID`), not on what the SVG shows.
- **Confidence**: High

## Observation: clusters and the entities inside them are sibling groups
- **Context**: Deciding that the outermost open group owns a shape.
- **Finding**: In description diagrams a package's group holds only its frame and title; each entity inside it opens
  its own group after the package's group is closed. Groups nest only inside one element (an entity's parts).
- **Impact**: A layer never mixes two elements. Nesting of packages comes from the model, not from the drawing (#423).
- **Confidence**: High (92 fixtures and 6 authored diagrams in `description-xdot.test.ts`)

## Observation: five `description-packagestyle` fixtures report a failed decoration on the console
- **Context**: Running fixtures through three backends in one test.
- **Finding**: `agent`, `artifact`, `component1`, `component2` and `storage` in `tests/fixtures/description-packagestyle/`
  make `Cluster#drawU` log `Cluster.drawU: decoration failed` (`src/core/svek/Cluster.ts:425`,
  `ClusterDecoration.getTextBlock: no USymbol resolved`) twice per plain `renderSync`, and draw the package without it.
  This is the existing SVG path, not the xdot backend.
- **Impact**: A test that draws these fixtures sees `console.error`; `description-xdot.test.ts` expects exactly this
  report and fails on any other.
- **Confidence**: High

## Observation: the SVG device keeps its paint between shapes
- **Context**: `DriverPixelSvg` sets a stroke and no fill.
- **Finding**: `SvgGraphics` starts with fill `black`, stroke `black`, width 1 and keeps each until a driver sets it
  again, so a pixel is filled with what the shape before it was filled with. `styleMe` writes no `style` at all when
  the width prints as `0`, which leaves the SVG default, no stroke.
- **Impact**: A backend that must show what the SVG shows needs the same state; `XdotGraphics` has it. Drivers cannot
  be reasoned about one shape at a time.
- **Confidence**: High

## Observation: description entities and links have no LineLocation
- **Context**: Writing the `line` attribute of the xdot output (#422).
- **Finding**: The jar passes the command's `LineLocation` to `reallyCreateLeaf` and to `new Link`
  (`CommandCreateElementFull.java:328`, `CommandLinkElement.java:351`), and writes it as `data-source-line` in
  the SVG. This port's description engine passes `undefined` (`parse-state-entities.ts`, `link-entities.ts`),
  so its SVG has no `data-source-line`. The conformance normalizer drops `data-*`, so no gate sees it. Passing
  a location to `Link` would add the attribute through `svek-edge-input.ts` and change SVG bytes.
- **Impact**: A fix is a conformance change to the description SVG, with its own PR. The xdot output reads
  `DescriptiveNode.line` / `DescriptiveLink.line` instead, which a fix can replace.
- **Confidence**: High

## Observation: a result line's LineLocation is where its text stands, not what called it
- **Context**: Source lines for elements that a procedure of an included file adds (#422).
- **Finding**: For `!include lib.puml` then `Box(a)`, the result line `rectangle a` has the location of the
  procedure's body line in `lib.puml` (parent: the `!include` line). Nothing upstream records the calling
  line. `UmlSource.linePositions` has the same meaning. `src/core/tim/TopLineLocation.ts` adds the line the
  outermost `executeLines` is running; `stdlib-sprite-compile.ts` keys a `WeakMap` on location objects and
  must look through `readLocationOf`.
- **Impact**: Anything that maps a result line back to the author's document must use
  `UmlSource.topLinePositions`. Any new identity-keyed map on `LineLocation` must use `readLocationOf`.
- **Confidence**: High

## Observation: entity.getDisplay() is not always the text the description entity image draws
- **Context**: The `label` attribute of a node (#422).
- **Finding**: The description entity image draws `Display.create(node.display.split('\n'))`; the core
  `Entity` holds `Display.getWithNewlines(...)`. They differ for a text with escaped backslashes
  (`C:\\new\\table\\`).
- **Impact**: Read the drawn text from the description record, not from the entity.
- **Confidence**: High

## Observation: a PNG sprite in a description label is laid out 3px wider than the jar
- **Context**: Probing a base64 PNG sprite in a description diagram for #425, against the oracle jar.
- **Finding**: For `sprite $png data:image/png;base64,<16x16>` and `rectangle "png <$png>" as c` above a second
  rectangle with a link, the jar's SVG is 84x151 with the `<image>` at x=44.212, y=17; this port's is 87x153 with
  it at x=47.659, y=17.334. Both draw the image 17 wide and high. Until #425 the description parser refused the
  sprite line, so no fixture covers it.
- **Impact**: A conformance delta in sprite placement inside a description label, for a parity mission. The
  xdot output follows this port's SVG.
- **Confidence**: High (one diagram measured)

## Observation: an `<image>` inside an SVG sprite is not drawn in a description label
- **Context**: Looking for a description diagram that draws a `UImageSvg` (#425).
- **Finding**: `sprite vec <svg ...><circle .../><image href="data:image/png;base64,..." .../></svg>` draws the
  circle and no image in a description label. `sax-text-image-use.ts` builds the `UImageSvg`; no description
  diagram probed reached it. The jar was not checked for this source.
- **Impact**: `DriverImageSvgXdot` is covered by unit tests only.
- **Confidence**: Medium

## Observation: a description diagram whose only element is hidden or removed differs from the jar
- **Context**: Testing empty results for #427, against the oracle jar (`scripts/oracle-render.sh`).
- **Finding**: `@startuml` / `rectangle A` / `hide A` / `@enduml`: the jar draws A (its `<rect>` and text); this
  port draws a 49x56 page with the `<!--entity A-->` comment and nothing else. The same source with
  `remove A`: the jar draws its crash page (`java.lang.IllegalStateException`); this port draws A. With a
  second element (`rectangle B`, `A --> B`, `hide A` or `remove A`) the two agree. The Java was not read.
- **Impact**: Two conformance deltas of the description SVG, for a parity mission. The xdot output follows this
  port's drawing, so `hide A` alone gives a graph with no nodes.
- **Confidence**: High (measured; mechanism not established)

## Observation: the interpreter's code iterators run top-level lines without `executeOneLineSafe`
- **Context**: Finding the document line of a preprocessor error for #427.
- **Finding**: An assignment, a condition and a loop header are consumed inside `CodeIterator*#peek`, which adds
  the line to the debug list and evaluates it there (`CodeIteratorAffectation.ts:59-63`). `executeOneLineSafe`
  never sees such a line. A function called from an assignment runs a nested `executeLines`, so "the line the
  outermost call is running" is the last line of the debug list at that moment, not the last line that
  `executeOneLineSafe` ran. `TopLineTracker#enter` reads it there.
- **Impact**: Anything that follows the interpreter per top-level line must read the debug list, not hook
  `executeOneLineSafe` alone.
- **Confidence**: High

## Observation: page parts in our SVG are mapped and drawn differently from the jar in three cases
- **Context**: #431, comparing the xdot page parts with our SVG and with the jar (oracle renders, 2026-12-27).
- **Finding**: Our SVG composes page parts as text and maps three colours of each style beforehand
  (`annotations/style.ts#resolveAnnotationStyles`), where the jar draws them through the document's one
  `UGraphic` (`TextBlockExporter.java:282-288`). Seen differences, with `skinparam monochrome reverse`:
  a mainframe's fill is `#FFF` in ours and `#000` in the jar (its fallback, the document background, is not
  mapped); `<color:red>` inside a title stays `#F00` in ours and is `#B3B3B3` in the jar. With
  `!option handwritten true`, the jar draws a legend's box by hand (a `<polygon>`), ours writes a `<rect>`.
- **Impact**: The xdot draws page parts through the mapper, so it has the jar's colours in the first two
  cases and differs from our SVG there. It follows our SVG in the third. A fix of the SVG should keep both in
  step: `chrome.ts#chromeDrawing` is the drawn form of the same composition.
- **Confidence**: High

## Observation: stale upstream line numbers in the chrome composition comments
- **Context**: #431, checking citations before repeating them.
- **Finding**: `annotations/chrome-export.ts` cites `UgDiagram.java:124-128` and `TextBlockExporter.java:159-203`
  for the chrome and margin order; in the current upstream tree that code is at `UgDiagram.java:184-198` and
  `TextBlockExporter.java:165-178`, `:282-288`. `annotations/style.ts` cites `TextBlockExporter.java:172-177`
  for the mapper; `description/index.ts` cites `DiagramChromeFactory.java:128` for `addWarnings`, now `:126`.
- **Impact**: Read the Java at the method name, not at the cited line, in these files.
- **Confidence**: High

## Observation: description element boxes are in the frame of the layout, not of the page
- **Context**: #431; a `document { Margin 30 }` style moved the drawing and not the xdot node boxes (#420).
- **Finding**: `DescriptionNodeGeo.x/y` and `SvekEdgeLine#getDotPath()` are in the layout's frame.
  `descriptionPicture#draw` draws that frame at the document margin (`CucaDiagram` default: left 0, top 0, so
  the offset is invisible by default), below a warning banner if there is one, and inside the page parts.
- **Impact**: Anything that joins layout boxes to the drawing adds that offset
  (`description-xdot.ts#PageOffset`, `xdot-page.ts`).
- **Confidence**: High

## Observation: a laid-out state diagram no longer holds the links inside a self-contained composite
- **Context**: #429; `state Outer { A1 --> B1 }` drew two links in the SVG and wrote no edge in the xdot.
- **Finding**: `Entity#overrideImage` removes the links that `isPureInnerLink12` finds from
  `diagram.getLinks()` when the driver makes the composite an image of its own (`abel/Entity.java:405-407`,
  called from `dot/CucaDiagramSimplifierState.java:65`). The pass of that composite still draws them. The mark
  comparison with the SVG did not see it: a layer whose link is unknown is drawn on the page.
- **Impact**: Read the links before `CucaDiagramFileMakerSvek#getTextBlock` (`state/index.ts#layoutState`).
  A gate that compares drawings must also compare the ids of the SVG's `entity`, `cluster` and `link` groups
  with the graph (`state-xdot-fixtures.test.ts`). `GroupMakerActivity` does the same for legacy activity.
- **Confidence**: High

## Observation: a command factory gives each line a fresh location
- **Context**: #429; a state that a procedure adds had the line inside the procedure body as its `line`.
- **Finding**: `UmlSource` carries text and parallel position arrays, and `PSystemCommandFactory#createSystem`
  builds a `LineLocationImpl` for each line from `linePositions`. The interpreter's `TopLineLocation` does not
  reach an `Entity` or a `Link`. Upstream's `UmlSource` holds the interpreter's `StringLocated` lines
  (`core/UmlSource.java:70-71`).
- **Impact**: `UmlSource.callerPositions` carries the calling line, and the factory wraps the location of such
  a line in a `TopLineLocation`. An engine with its own parser loop (description) reads `topLinePositions`.
- **Confidence**: High

## Observation: a base tree for a byte comparison needs the ignored assets
- **Context**: #429; comparing the SVG of every corpus fixture between the working tree and `git archive HEAD`.
- **Finding**: An archive has no `assets/stdlib` and no `packages/*/assets` or `packages/*/generated`
  (gitignored). Without them 65 fixtures of c4, class, component, salt and sequence differ, because the base
  tree draws an error page for a standard-library include.
- **Impact**: Link those folders into the archive before comparing.
- **Confidence**: High

## Observation: `src/core/block-extractor.ts` is over the 500-line limit
- **Context**: #429 added one field to `UmlSource`.
- **Finding**: The file had 546 lines before the change and has 552 after it. It is on no complexity ignore
  list; the hook blocks `Write` and `Edit` on it.
- **Impact**: A cleanup of its own: the file holds the block splitter and the `UmlSource` types, which can part.
- **Confidence**: High

## Observation: `readGraph` gives `null`, not `undefined`, for a node without a position
- **Context**: #429, a test that every node of a written graph has a position (dot-explorer's rule for `ready`:
  `handle-file.ts` compares `positioned` with the node count, `extract.ts` counts `node.position()` that is truthy).
- **Finding**: `GraphReader` node `position()` is `{x, y} | null` (`@knowvah/dot-engine` `api/read-graph.d.ts`).
  A first version of the test compared with `undefined` and passed for every fixture. With `null` it found two:
  a note on a composite state that svek lays out as one leaf wrote an edge to a node the file never declared,
  because `xdot-graph.ts#connectorEdgeOf` did not anchor a container end as `edgeOf` does.
- **Impact**: Any edge the graph builder writes must go through `endedAt`. Test helpers that read dot-engine's
  values check `null`.
- **Confidence**: High

