# ADR-004: xdot output for graph-like diagrams

## Status

Accepted (2026-12-27) by the maintainer. Prototype: #417. Parent epic: #415.

## Context

#415 adds a second output beside SVG: the laid-out diagram as
[xdot](https://graphviz.org/docs/outputs/canon/#xdot), so that a graph viewer
(`@knowvah/dot-explorer`) can search a diagram, show an element's details and focus on
one node. The epic fixes three rules: SVG output stays byte-identical, the drawing steps
come from the same drawing calls as the SVG, and no SVG-string-to-xdot converter.
Upstream has no such output, so it is an addition, recorded in `DIVERGENCES.md`, not a
port.

#417 asked for a throwaway prototype before anything is built, and for this ADR to settle
five questions. The prototype is not in the repository. Its times are below and its
screenshots are in `ADR-004-assets/`.

## Finding

The approach works without a change in `src/`.

```plantuml
@startuml
left to right direction
rectangle "parse" as parse
rectangle "layout\n(dot-engine)" as layout
rectangle "body draw calls\n(SvekResult order)" as draw
rectangle "UGraphicSvg" as svg
rectangle "recorder\n(new UGraphic backend)" as rec
rectangle "xdot writer\n(plain data to text)" as writer
artifact "SVG" as svgOut
artifact "xdot" as xdotOut
parse --> layout : diagram
layout --> draw : solved pass
draw --> svg : render()
draw --> rec : renderXdot()
svg --> svgOut : document
rec --> writer : display list: shapes by\nentity, cluster and link
layout --> writer : boxes and names
writer --> xdotOut : text
@enduml
```

- **Recording.** A `UGraphic` backend beside `UGraphicSvg` received description's body
  (`renderer-draw-sequence.ts#drawBody`) and recorded each shape under the group that was
  open. `startGroup` already names the owner: `UGroupType.DATA_UID` for an entity and a
  cluster (`Cluster.ts:295-303`), `DATA_ENTITY_1_UID` and `DATA_ENTITY_2_UID` for a link
  (`SvekEdge.ts:181-194`). Those uids join the shapes to the layout's boxes
  (`DescriptionNodeGeo`).
- **Reading back.** dot-engine 2.21.0 parsed the text, and `readGraph` found a position
  for every node.
- **Viewer.** dot-explorer 4.8.0 opened both fixtures as `ready`, and the picture matched
  our SVG: a package, a nested package, a labelled link, a note, and links from node to
  package, package to package and package to its own child
  (`ADR-004-assets/viewer-sample.png`, `viewer-package-links.png`). A selected link is
  titled by its two node names, and search covers node names and attribute values
  (`viewer-search-details.png`).
- **Nothing is lost.** In a second experiment every `draw`, group and link call that
  reaches `UGraphicSvg` was held in a list, with the shape and a copy of its param, and
  replayed before the document was written. The SVG was byte-identical on all 151
  component and use case corpus fixtures that draw through it.
- **Cost.** Recording and writing take less time than drawing the SVG does. Layout is
  nearly all of the time, and it depends on where the extra edges point (table below).

Three things the prototype got wrong first, which the real backend must not:

- A font family is a Java logical name (`SansSerif`). The SVG driver maps it
  (`FontStack#getSvgFamily`, `svg-graphics-elements.ts:74`); the recorder must use the same
  mapping, or a viewer falls back to its default font.
- An entity's qualified name is joined with the diagram's separator, which is U+0001 in a
  description diagram. The SVG prints dots only because `UGroup#put` replaces every
  non-word character.
- Entity groups carry `ID=entity_<name>`, not the uid. The join key is `DATA_UID`.

### Times

Apple M2 Max, Node 25.2.1, dot-engine 2.21.0, one warm run per row, load average about 4
of 12 cores. A component diagram of `n` components: a ternary tree of links, and for the
last three shapes `n/2` more links. `forward` points them at a deeper level, `back` at a
shallower one, `cross` at the same level. `pkg` is the tree in packages of 25.

| Nodes | Shape | Links | Parse | Layout | Record + write | Whole export | SVG draw, for scale | Native `dot`, same input | xdot size |
|---|---|---|---|---|---|---|---|---|---|
| 100 | tree | 99 | 5 ms | 0.04 s | 14 ms | 0.08 s | 19 ms | 0.03 s | 119 KB |
| 100 | pkg | 99 | 7 ms | 0.06 s | 16 ms | 0.10 s | 22 ms | 0.03 s | 130 KB |
| 100 | cross | 149 | 6 ms | 0.08 s | 16 ms | 0.12 s | 23 ms | 0.03 s | 152 KB |
| 100 | forward | 149 | 6 ms | 0.08 s | 16 ms | 0.12 s | 23 ms | 0.03 s | 150 KB |
| 100 | back | 149 | 6 ms | 0.13 s | 17 ms | 0.17 s | 22 ms | 0.06 s | 160 KB |
| 1,000 | tree | 999 | 34 ms | 0.44 s | 102 ms | 0.61 s | 137 ms | 0.11 s | 1.2 MB |
| 1,000 | pkg | 999 | 36 ms | 0.53 s | 110 ms | 0.71 s | 141 ms | 0.07 s | 1.4 MB |
| 1,000 | cross | 1,499 | 41 ms | 1.40 s | 126 ms | 1.61 s | 170 ms | 0.50 s | 1.8 MB |
| 1,000 | forward | 1,499 | 38 ms | 8.52 s | 125 ms | 8.72 s | 159 ms | 3.61 s | 1.8 MB |
| 1,000 | back | 1,499 | 38 ms | 296 s | 132 ms | 296 s | 171 ms | 142 s | 2.1 MB |
| 3,000 | tree | 2,999 | 88 ms | 2.00 s | 296 ms | 2.45 s | 382 ms | 0.70 s | 3.8 MB |
| 3,000 | pkg | 2,999 | 100 ms | 2.26 s | 311 ms | 2.74 s | 393 ms | 0.23 s | 4.4 MB |
| 3,000 | cross | 4,499 | 104 ms | 8.59 s | 368 ms | 9.13 s | 473 ms | 3.30 s | 5.3 MB |
| 3,000 | forward | 4,499 | 108 ms | 626 s | 383 ms | 627 s | 515 ms | 266 s | 6.0 MB |
| 3,000 | back | 4,499 | | not measured | | not measured | | stopped at 900 s | |

"Whole export" is parse, layout, record and write. It leaves out the SVG draw, which the
xdot path does not run. Native `dot` is Graphviz 16.1.2 on the DOT text our engine sent to
layout (`dot -Tsvg`, process start included).

- **Layout is the cost.** It is 55% of the export at 100 tree nodes and over 99% on the
  slow shapes. Recording and writing grow in step with the diagram: about 15 ms, 115 ms
  and 340 ms.
- **The shape decides.** 1,000 components take 0.6 s as a tree and 296 s with 500 links
  that point back up. Native `dot` shows the same curve (0.11 s to 142 s), so the cost is
  in the algorithm. dot-engine takes 2.1 to 2.6 times as long as native on the slow rows.
- **3,000 back** was not measured: native `dot` had not finished after 15 minutes.
- **Size and read-back.** The xdot text is 1.1 to 1.3 times the SVG. dot-engine reads it
  back (`parse` and `readGraph`) in 25 to 31 ms, 157 to 271 ms and 471 to 728 ms.
- **Memory.** The Node process peaked at 341 to 580 MB for 1,000 nodes and 597 to 849 MB
  for 3,000, with both outputs held.

## Decision

### 1. Functions and result

Five functions in `src/index.ts`, one beside each SVG function, with the same
`RenderOptions` and the same resolution of includes, themes and sprites:

| SVG | xdot |
|---|---|
| `renderSync` | `renderXdotSync(source, options?): XdotResult` |
| `render` | `renderXdot(source, options?): Promise<XdotResult>` |
| `renderPagesSync` | `renderXdotPagesSync(…): XdotResult[]` |
| `renderPages` | `renderXdotPages(…): Promise<XdotResult[]>` |
| `renderAll` | `renderXdotAll(…): Promise<XdotResult[]>` |

```ts
export type XdotResult =
  | { readonly kind: 'graph'; readonly xdot: string; readonly nodes: number; readonly edges: number }
  | { readonly kind: 'unsupported'; readonly diagramType: DiagramType }
  | { readonly kind: 'error'; readonly reason: 'source' | 'include' | 'internal';
      readonly message: string; readonly line?: number };
```

- They never throw for a bad source, as `render` never does. A result is plain data: it
  survives `structuredClone` and `JSON.stringify`.
- `nodes` and `edges` count the author's elements. Anchors (decision 3) are not counted.
- `diagramType` is the registry's name for the engine (`DiagramType`,
  `core/block-extractor.ts`), exported with the result type.
- `line` counts from 1 in the author's own source.
- An engine supports xdot by implementing one optional plugin method, which draws its
  body into a `UGraphic` and returns its boxes and names. A plugin without it is
  `unsupported`, known as soon as the plugin is resolved and before layout. The xdot path
  never calls `plugin.render`, so asking for xdot builds no SVG.

### 2. Names

- A **node** is named by its path in the namespace tree, joined with `.`
  (`Quark#toStringPoint`, `Quark.ts:55-59`): `fe` at the root, `web.fe` inside package
  `web`. It is what the SVG shows as `data-qualified-name` for names made of word
  characters.
- A **container** is `subgraph "cluster_<path>"`.
- If two elements get the same name (a `.` inside an alias can cause it), the later one in
  creation order gets `#2`, `#3`, … appended. DOT would otherwise merge them into one node.
- **Stability.** A name depends only on the element's own code and the codes of its
  containers. Adding, removing or reordering other elements does not change it. An
  element the engine names itself (a note is `GMN<n>`,
  `CommandFactoryNoteOnEntity.ts:281`) keeps its name only while the source is unchanged.
  The uid (`ent0002`) is not used: it is a counter, so one new element renames every later one.

### 3. A link to a container

DOT edges join only nodes, so a linked container gets an **anchor**: one node inside its
cluster, named as the container (`web`), with no drawing. The edge ends there and carries
Graphviz's own `lhead` or `ltail` with the cluster's name; the graph has `compound=true`.
This is how Graphviz users write such an edge, and how svek itself lays it out (`za<uid>`,
`Cluster.ts:157-166`).

```dot
subgraph "cluster_web" { "web" [shape=none, style=invis, label="", width=0, height=0, pos="…"]; … }
"u" -> "web" [lhead="cluster_web", pos="…", _draw_="…"];
```

- A node and a subgraph have separate names in DOT, so `web` and `cluster_web` do not clash.
- The edge's `pos` and drawing are the link as our SVG draws it, clipped at the box.
- A container gets an anchor only if a link needs one. An empty package is drawn as a
  leaf, so it is an ordinary node and needs none.
- Rejected: ending the edge at one of the container's children. It names the wrong
  element, and a link from a package to its own child becomes a loop.
- Rejected: an anchor with an internal name. Selecting the link would show that name.

#428 uses the same device for a place that is no element: the point where an association
class meets its association (`(A, B) .. C`). The engine cuts the author's link `A -- B` in
two at a helper leaf (`AbstractClassOrObjectDiagram.java:143-176`). The xdot has the link
as the author wrote it, one edge `A -> B` with the drawing of both halves, and the point as
an anchor named `(A, B)`: the author's own words for it, never the engine's `apoint<n>`.
The line to `C` ends at that anchor.

Measured in dot-explorer 4.8.0: the selected link is titled `u → web`. A search for `web`
lists the anchor beside `web.fe`, and marks it with a dot, until dot-explorer leaves
`style=invis` nodes out of search and Focus. That is work for dot-plugins, and #423's last
condition waits for it.

### 4. Images

An `I` step names an image; it does not hold one. Each distinct image is stored once, as a
graph attribute `_image_<n>_` whose value is a `data:` URI, and every `I` step that draws
it has that attribute's name. `n` counts from 0 in order of first use. Two images are the
same if their data is the same text, so a sprite drawn 200 times in one color is stored
once, and the same sprite in two tints twice.

```dot
graph [_image_0_="data:image/png;base64,…"];
"api" [_draw_="… I 40 120 48 48 9 -_image_0_ "];
```

Rejected: the `data:` URI inside each `I` step. It is simpler to read, and repeats the
data for every use. A file never holds a URL or a path.

### 5. Attribute names

| Stable (public API) | Meaning |
|---|---|
| node and cluster names | decision 2 |
| `label` | the display text, without creole markup |
| `type` | the author's keyword: `component`, `database`, `package`, `note`, … On a link: `dependency`, `extension`, … as the SVG's `data-link-type` |
| `stereotype` | the labels, without guillemets, separated by a space |
| `dir` | Graphviz's: `back` or `both` when the arrowhead is not at the head. An edge keeps the source's order of ends |
| `lhead`, `ltail`, `compound` | decision 3 |
| `URL`, `tooltip` | Graphviz's names for `[[link{tooltip}]]` |
| `pos`, `width`, `height`, `bb`, `xdotversion` | as `dot -Txdot` writes them: points, y up, sizes in inches. One PlantUML pixel is one point |
| `_draw_`, `_ldraw_`, `_hdraw_`, `_tdraw_`, `_hldraw_`, `_tldraw_`, `_image_<n>_` | they draw what the SVG draws |

- #429 added `description`; #428 added `fields`, `methods` and `generic` (what a class
  shows under its name, and the parameter of a generic class).
- Later stories add names under one rule: the author's term, lower case, no prefix, and
  never a name Graphviz defines with another meaning. A unit test holds the list against
  Graphviz's attribute table. (`type` and `stereotype` are read nowhere in Graphviz
  `16bcc988d`.)
- **Not API:** `shape` and `style` (hints for a viewer's overview, hit test and highlight:
  without `shape=box` dot-explorer marks a match with an oval), where an anchor sits, how
  steps are split and rounded inside the `_…draw_` attributes, and the order of attributes.

### 6. The recording is a display list, and the SVG path stays as it is

The recorder does not write xdot steps. It keeps a **display list**: per entity, cluster,
link and page, the klimt shapes as drawn, each with its resolved stroke, colors and
position, as plain data in the SVG frame. A second step lowers that list to xdot (arcs and
rounded corners to cubic curves, y up) and hands it to the writer.

- The list is the standard form for any output that is not the SVG: xdot now, and a
  canvas, a hit test or a JSON scene later, without another change in drawing code.
- Its gate is the experiment above, kept as a test: replaying the list into `UGraphicSvg`
  gives the direct SVG, byte for byte, on the conformance corpus. A list that passes has
  lost nothing.
- The SVG is **not** rendered from the list. Upstream picks one `UGraphic` backend per
  format and draws straight into it (`TextBlockExporter#createUGraphic`,
  `TextBlockExporter.java:349-390`: PNG, SVG, PDF, EPS, TikZ, text, and `UGraphicDebug`,
  which is itself a recorder). A pass through the list would add time and memory to every
  render, and move every pinned fixture onto a path upstream does not have, for no change
  in output.
- Rejected: a new scene model (elements with shapes) that both outputs are generated
  from. It is a second renderer, which the epic rules out.
- The list is not neutral in one respect. Drawing code asks its backend questions
  (`getStringBounder()`, and upstream's `matchesProperty("SVG")` at
  `EmbeddedDiagram.java:162-229` and `SvgSaxParser.java:710`, `"TIKZ"` in nine more
  places), so a list holds the answers of the backend it was recorded for. The recorder
  answers as the SVG backend does.

It does not replace #301 to #304. Class and state still build SVG text with the string
helpers of `core/svg.ts` (`rect`, `text`, `path`; 33 and 14 source files import them), so
no list sees those shapes until the engines draw through the core classes.

Since #436 state draws its whole block through the core classes, and #429 records it. A
`SvekResult` moves a composite with an entry or exit point each time it is walked
(`svek/Cluster.java:342`), so the picture of such an engine draws its block once, into a
list, and replays that list where the page puts the block.

Class draws every page through the core classes too, and #428 records it the same way.

Legacy activity already drew through the same export; #443 records it with no change to its
drawing.

Sequence has no entities, no links and no `SvekResult`: it draws the page on one graphic,
in passes (`sequence/renderer.ts#drawSequencePasses`). #444 runs those passes on the
recording graphic. The groups upstream opens already say whose a shape is, in attributes
of their own: the three groups of a participant name it with `DATA_ENTITY_UID`
(`Participant.java:233-262`), and the group of a message names its participants with
`DATA_PARTICIPANT_1` and `DATA_PARTICIPANT_2` (`AbstractMessage.java:319-326`). So a group
that names an element with `DATA_ENTITY_UID` is a part of that element, and a link may
state its ends (`XdotLink.ends`). The second is needed in any case: a message from or to
the outside names its one participant twice (`MessageExo.java:73-80`), and its other end
is an anchor (decision 3), named `[` or `]`.

Activity in the newer syntax has no entities, no links and no groups: the jar's SVG of
one has no `<g>` around a step or an arrow (`Swimlanes.java:238-264`). Since #445 it draws
on a `UGraphic`, and #446 runs those calls on the recording graphic. Nothing in the
drawing says whose a shape is, so the export says it: it reads the graph from the layout,
names the owner of each node and arrow on a copy of the geometry, and the drawing calls
mark what is named (decision 7). An arrow has no ends in the layout, only points; an end is
the step whose box the point is on. An arrow that ends on another arrow goes on along it
(#455), so an edge may be drawn in several pieces, and may share a piece with other edges.
A shared piece is drawn with one of them, and a link states its route (`XdotLink.route`)
where its own drawing does not show the whole of it. What leads to no step is drawn on the
page.

### 7. Parts of a link

Graphviz splits an edge's drawing into line, head, tail and three labels. `SvekEdge#drawU`
draws them in that order (`SvekEdge.ts:218-247`) but as anonymous shapes. It will tell
the graphic which part comes next through an optional method that only the recorder has,
called as `startGroup?.` is today. The SVG backend lacks the method, so its output cannot
change, and the replay test skips the call. This adds port-only calls inside a mirrored
method, and is named in `DIVERGENCES.md` with the output itself.

#429 uses the same pattern for elements (`klimt/drawing/element-mark.ts`). A pseudo state
draws in no group, and a pass inside a composite state is translated as it is drawn, so
`SvekResult#drawU` and `ConcurrentStates#drawU` tell the graphic which element comes next
and how large it is. The recorder keeps the box where the graphic stands, which is the
box of the element on the page.

#446 adds the scope of a link (`link-part.ts#startLink`, `closeLink`). A link names itself
with the group it is drawn in (`UGroupType.DATA_UID`), and an activity arrow is drawn in
no group, as in the jar. The shapes inside the scope are the link's, and `markLinkPart`
is heard inside it as inside a group. The SVG backend has neither method.

## Consequences

- **Public API grows** by five functions, one type and the attribute table. They follow
  semver from the release that ships #420.
- **xdot cannot express everything.** Shadows, dash patterns other than dashed and
  dotted, wavy underlines and `textLength` spacing are lost or approximated. The recorder
  counts each loss, and #419 documents the list. Linear gradients and opacity survive
  (xdot 1.5 and `#rrggbbaa`).
- **A viewer draws in Graphviz's order**, each node followed by its edges. Our SVG draws
  every link after every leaf. They differ only where a link crosses a node.
- **Large diagrams are slow in layout, not in export**, and the layout cannot be
  cancelled. A host should call the function in a worker and end the worker to cancel.
- **dot-plugins has work to do:** draw `_image_<n>_` images, leave `style=invis` nodes out
  of search and Focus, and (optional) space a text to its stated width. Its details panel
  lists `pos` and `lhead` with the author's terms today, which #421 has to settle.
- **Not decided here:** how page parts are written (#431). Class and state wait for #301
  to #304, as the epic says (state: done in #436 and #429; class: done in #428).
- **`!pragma layout elk`, decided in #447.** The prototype refused it. A diagram that ELK
  lays out is exported as any other: ELK's drawing names each element with its box and each
  link with its ends (decision 6), because it draws them in no group. An edge's `pos` is
  ELK's route: each straight section is one cubic curve with its control points on the
  section. `renderXdotSync` needs `options.elk`, as `renderSync` does, and answers an
  `error` that says so without it.
- **Scope, amended 2026-12-30 by the maintainer.** The epic put sequence and activity
  diagrams out as "not graphs of nodes and links". They are in: a large one is easier to
  read where a viewer zooms and searches. Legacy activity is done (#443), and so are
  sequence (#444) and activity in the newer syntax (#446, after its draw layer moved onto
  `UGraphic` in #445). ELK is done too (#447, outside the epic).
