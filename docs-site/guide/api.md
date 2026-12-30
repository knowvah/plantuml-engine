# API reference

The public entry point is `src/index.ts` — the package's only `exports`
subpath (`package.json`). Everything below is re-exported from there;
nothing else in `src/` is reachable from the built package.

- **Rendering functions** — `renderSync`, `renderPagesSync`, `render`,
  `renderPages`, `renderAll`
- **xdot output** — `renderXdotSync`, `renderXdot`, `renderXdotPagesSync`,
  `renderXdotPages`, `renderXdotAll`, and the `XdotResult` type
- **Options** — the `RenderOptions` type
- **Assembly** — `assembleSvg`
- **Include resolution** — `prepareIncludeStore`, its error classes, and
  `SecurityProfile`
- **Stdlib bundles** — `stdlibStore`/`withStdlib`, `stdlibRegistry`,
  `remoteStdlib`, `spriteSplitStdlib`
- **Vendored assets** — `combineAssetStores`

## Rendering functions

### `renderSync`

```ts
function renderSync(source: string, options?: RenderOptions): string;
```

Parses `source`, resolves the theme, lays out the diagram, and renders it to
an SVG string — synchronously. Throws no exceptions to the caller: parse and
layout errors are caught internally and rendered as a small error SVG
instead. Returns page 1 of `renderPagesSync`'s result.

- **`source`** — PlantUML-language diagram source. Only the first `@start*`
  block is rendered.
- Cannot fetch. If `source` contains an `!include` directive and
  `options.includeStore` is not supplied, `renderSync` returns an error SVG
  rather than resolving it — it never reaches the network. Either call
  `render()`, or prefetch the includes yourself with `prepareIncludeStore()`
  and pass the result as `options.includeStore`. See
  [The include-resolver seam](#the-include-resolver-seam).
- Returns an error SVG if no diagram type in `source` matches a registered
  plugin, or if the resolved plugin does not support synchronous layout
  (message: "renderSync() is not supported for this diagram type").

### `renderPagesSync`

```ts
function renderPagesSync(source: string, options?: RenderOptions): string[];
```

Every PAGE of the first `@start*` block, in page order — the multi-page
sibling of `renderSync`, which returns only `renderPagesSync(...)[0]`. Only
`newpage` in a sequence diagram produces more than one page today; every
other engine, and every error path, returns a one-element array. Same
`!include`/error-SVG behavior as `renderSync`.

### `render`

```ts
function render(source: string, options?: RenderOptions): Promise<string>;
```

Same as `renderSync`, but async: resolves the FIRST block's `!include`
directives first (via `prepareIncludeStore()` internally, using
`options.fetcher`/`options.includeStore`/`options.stdlibRegistry` if
supplied), then renders it. Falls back to an async layout path for diagram
types that don't implement synchronous layout. Returns page 1 of
`renderPages`'s result. Never throws — returns an error SVG on any failure,
include resolution included.

### `renderPages`

```ts
function renderPages(source: string, options?: RenderOptions): Promise<string[]>;
```

The async, `!include`-resolving sibling of `renderPagesSync`: every page of
the first `@start*` block.

### `renderAll`

```ts
function renderAll(source: string, options?: RenderOptions): Promise<string[]>;
```

Renders **every** `@start*` block found in `source` and returns one SVG
string per block (page 1 of each, for a paginating block), in source order.

Each block's `!include`s are resolved from its OWN raw text, independently
of its siblings: a block whose includes all resolve renders normally even
when another block's `!include` fails, and the failing block's entry is an
error SVG rather than discarding the whole document. (`prepareIncludeStore`
itself rejects its whole call on the first failing target — `renderAll`
scopes that call to one block at a time to get this per-block isolation;
`render()`/`renderPages()` call it on the whole document because they only
ever consume the first block anyway.)

## xdot output

SVG is a picture. A tool that lets a reader search a diagram, read an
element's details or focus on one node needs the graph too. These functions
return the laid-out diagram as
[xdot](https://graphviz.org/docs/outputs/canon/#xdot): DOT text with
positions and drawing steps, as `dot -Txdot` writes a graph. A viewer of
xdot files needs no layout engine to show it, and what it draws is what the
SVG shows.

Upstream PlantUML has no such output. Component, deployment, use case,
state, class, object, sequence and activity diagrams (in both syntaxes) are
supported; every other diagram type reports `unsupported`.

### `renderXdotSync`

```ts
function renderXdotSync(source: string, options?: RenderOptions): XdotResult;
```

The first `@start*` block of `source` as xdot. It takes the options of
`renderSync` and resolves includes, themes and skinparams exactly as
`renderSync` does: the two share one pipeline up to the drawing. The diagram
is parsed and laid out once, and no SVG is built. Like `renderSync` it cannot
fetch, so an `!include` needs `options.includeStore`.

```ts
import { renderXdotSync } from '@knowvah/plantuml-engine';

const result = renderXdotSync(`@startuml
actor User
package web {
  component frontend <<spa>> #LightBlue
  database db
}
User --> frontend : uses
frontend "1" --> "many" db
@enduml`);

if (result.kind === 'graph') {
  console.log(result.nodes, result.edges); // 3 2
  await writeFile('diagram.xdot', result.xdot);
}
```

`result.xdot` is, with `…` for the positions and the drawing steps:

```dot
digraph {
  graph [bb="…", xdotversion="1.7", _draw_="…"];
  subgraph "cluster_web" {
    graph [label="web", type="package", alias="web", line="3", bb="…", _draw_="…", _ldraw_="…"];
    "web.frontend" [label="frontend", type="component", alias="frontend", stereotype="spa", package="web", line="4", fillcolor="#add8e6", shape="box", pos="…", …];
    "web.db" [label="db", type="database", alias="db", package="web", line="5", shape="box", pos="…", …];
  }
  "User" [label="User", type="actor", alias="User", line="2", shape="box", pos="…", width="…", height="…", _draw_="…", _ldraw_="…"];
  "User" -> "web.frontend" [label="uses", type="dependency", line="7", pos="…", _draw_="…", _hdraw_="…", _ldraw_="…"];
  "web.frontend" -> "web.db" [taillabel="1", headlabel="many", type="dependency", line="8", pos="…", …];
}
```

- A **node** is named by its path in the namespace tree, joined with `.`:
  `frontend` inside package `web` is `web.frontend`. The name does not change
  when other lines of the source are edited. Two elements with one path are
  told apart by `#2`, `#3` in the order the source makes them.
- An **edge** runs from the element the source names first to the one it
  names second. Edges are written in source order, so parallel links between
  the same two elements stay apart and in order.
- `pos`, `width`, `height` and `bb` are as `dot -Txdot` writes them: points,
  y up, sizes in inches. One PlantUML pixel is one point.
- The `_draw_` family draws what the SVG draws. An edge keeps its line
  (`_draw_`), its arrowheads (`_hdraw_`, `_tdraw_`) and its labels
  (`_ldraw_`, `_hldraw_`, `_tldraw_`) apart, as Graphviz does.
- A **package**, or any other element that holds elements, is a cluster:
  `subgraph "cluster_<name>"`, around the clusters and nodes of what it
  holds, with its box in `_draw_`, its title in `_ldraw_` and the attributes
  a node has. A package that holds nothing is drawn as a leaf and is a node.
- A **link that ends at a package** is an edge to a node that has the name
  of the package, stands inside its cluster and draws nothing
  (`style="invis"`, `label=""`). The edge names the cluster in `lhead` or
  `ltail`, and the graph has `compound="true"`, as Graphviz users write such
  an edge:

  ```dot
  subgraph "cluster_web" { "web" [shape="none", style="invis", label="", pos="…", width="0", height="0"]; … }
  "User" -> "web" [lhead="cluster_web", pos="…", _draw_="…"];
  ```

  A package gets this node only when a link ends at it.
- Inside a cluster, an attribute that a cluster around it has and it has not
  is written empty (`stereotype=""`). DOT gives a subgraph the attributes of
  the graph around it, so without that a package would show the stereotype of
  the package it is in.

#### State diagrams

- A **state** is a node, and so is each pseudo state. `type` says which:
  `state`, `start`, `end`, `choice`, `fork`, `join`, `history`, `history*`
  (deep history), `junction`, `entrypoint`, `exitpoint`, `inputpin`,
  `outputpin`, `expansioninput`, `expansionoutput`.
- A **composite state** is a cluster, whether or not a transition crosses
  its border. A transition to the composite itself ends at its helper node,
  as a link to a package does, and so does the line of a note on it.
- An **entry or exit point** is a node inside the cluster of its composite,
  with its centre on the border. A transition through it is two edges, each
  ending at the point.
- **Concurrent regions** (`--` or `||`): the states of the first region
  stand in the cluster of the composite. Each later region is a cluster of
  its own inside it, with `type="concurrent"`, an empty `label` and no
  drawing. The dividers between regions are part of the composite's
  drawing.
- What a state shows under its name (`state A : text`, `A : more`) is its
  `description`, one line of the source per line, so a search finds it. The
  text of a transition is the edge's `label`.

  ```plantuml
  @startuml
  state Active {
    state Idle : waiting for input
    [*] --> Idle
    Idle --> Busy : job
    --
    Up --> Down
  }
  [*] --> Active
  @enduml
  ```

  ```dot
  subgraph "cluster_Active" {
    graph [label="Active", type="state", alias="Active", line="2", bb="…", _draw_="…", _ldraw_="…"];
    subgraph "cluster_Active.CONC1" {
      graph [type="concurrent", alias="CONC1", package="Active", line="6", label="", bb="…", _draw_="", _ldraw_=""];
      "Active.CONC1.Up" [label="Up", type="state", alias="Up", package="Active.CONC1", line="7", …];
      "Active.CONC1.Down" [label="Down", type="state", alias="Down", package="Active.CONC1", line="7", …];
    }
    "Active" [shape="none", style="invis", label="", pos="…", width="0", height="0"];
    "Active.Idle" [label="Idle", description="waiting for input", type="state", alias="Idle", package="Active", line="3", …];
    "Active.*start*Active" [type="start", alias="*start*Active", package="Active", line="4", …];
    "Active.Busy" [label="Busy", type="state", alias="Busy", package="Active", line="5", …];
  }
  "*start*" [type="start", alias="*start*", line="9", …];
  "Active.*start*Active" -> "Active.Idle" [type="dependency", line="4", pos="…", _draw_="…", _hdraw_="…"];
  "Active.Idle" -> "Active.Busy" [label="job", type="dependency", line="5", pos="…", _draw_="…", _hdraw_="…", _ldraw_="…"];
  "Active.CONC1.Up" -> "Active.CONC1.Down" [type="dependency", line="7", pos="…", _draw_="…", _hdraw_="…"];
  "*start*" -> "Active" [type="dependency", line="9", lhead="cluster_Active", pos="…", _draw_="…", _hdraw_="…"];
  ```

  `[*]` is named `*start*` or `*end*`, with the name of its composite after
  it inside one (`*start*Active`); `[H]` and `[H*]` are `*historical*…` and
  `*deephistory*…`; a region is `CONC<n>`.

#### Class and object diagrams

- A **class** is a node, and so is everything declared like one. `type` is
  the keyword: `class`, `abstract class`, `interface`, `enum`, `annotation`,
  `entity`, `exception`, `metaclass`, `protocol`, `struct`, `record`,
  `dataclass`, `circle`, `object`, `map`, `json`, `diamond`. `abstract A`
  and `abstract class A` are both `abstract class`; `<>` is `diamond`.
- A **package** or a **namespace** is a cluster with `type="package"`, or
  with the name of the shape its stereotype gives it (`<<Frame>>` is
  `frame`). An empty package is a node, as it is drawn.
- What a class shows under its name is in **`fields`** and **`methods`**,
  one member a line, so a search finds a member. Each line starts with what
  the author wrote before the text: `{static}` or `{abstract}`, then the
  visibility character (`+`, `-`, `#`, `~`). A member that the diagram
  hides (`hide members`, `hide private members`, `hide A methods`) is not
  listed, and neither is a dividing line (`--`, `..`, `==`, `__`).
  - The constants of an enum and the lines of an object are `fields`.
  - An entry of a map is a field, `key => value`; an entry that a link
    starts at is the key alone.
  - Each value of a JSON entity is a field with its place before it:
    `b.c: text`, `a[0]: 1`.
- The parameter of `class Box<T>` is **`generic`**.
- A **link** says its kind in `type` (`extension`, `composition`,
  `aggregation`, `dependency`, `association`, …), and the text at each end
  in `taillabel` and `headlabel`. The qualifier of a qualified association
  (`A [key] --> B`) is the first line of its end.
- An **association class** (`(A, B) .. C`) cuts the association between `A`
  and `B` in two at a point. The xdot has the association as the one edge
  the author wrote, `A -> B`, with its label, both quantifiers and the
  drawing of both halves. The point is a helper node named `(A, B)`, with
  no drawing; the line to `C` ends there. The point's own dot is drawn on
  the page.
- A **lollipop** (`A -() Api`, `A ()- Api`) is a node of type `lollipop`
  with the interface's name as its `label`. The engine makes its name
  (`Alol<n>`), which stays the same only while the source does.
- **`newpage`** gives one page for each part, as the SVG functions do.
  `renderXdotSync` returns the first; `renderXdotPagesSync` returns all.

  ```plantuml
  @startuml
  package shop {
    class Order {
      +id : int
      -total : Money
      +{abstract} price() : Money
    }
    class Product
    class OrderLine {
      quantity : int
    }
  }
  Order "1" --> "*" Product : holds
  (Order, Product) .. OrderLine
  @enduml
  ```

  ```dot
  subgraph "cluster_shop" {
    graph [label="shop", type="package", alias="shop", line="2", bb="…", _draw_="…", _ldraw_="…"];
    "shop.Order" [label="Order", fields="+id : int\n-total : Money", methods="{abstract} +price() : Money", type="class", alias="Order", package="shop", line="3", …];
    "shop.Product" [label="Product", type="class", alias="Product", package="shop", line="8", …];
    "shop.OrderLine" [label="OrderLine", fields="quantity : int", type="class", alias="OrderLine", package="shop", line="9", …];
    "(shop.Order, shop.Product)" [shape="none", style="invis", label="", pos="…", width="0", height="0"];
  }
  "shop.Order" -> "shop.Product" [label="holds", taillabel="1", headlabel="*", type="dependency", line="13", pos="…", _draw_="…", _hdraw_="…", _ldraw_="…", _hldraw_="…", _tldraw_="…"];
  "(shop.Order, shop.Product)" -> "shop.OrderLine" [type="association", dir="none", line="14", pos="…", _draw_="…"];
  ```

#### Legacy activity diagrams

The older activity syntax, with `(*)` and arrows between quoted steps. The
newer one (`:step;`, `start`, `if … endif`) is the next section.

- An **activity** is a node, and so are the start, the end, a branch and a
  synchronisation bar. `type` says which: `activity`, `start`, `end`,
  `branch`, `bar`.
- The start is named `start` and the end `end`. A branch has no name of the
  author's, so it has the engine's: `#` and a number.
- A **partition** is a cluster of type `partition`, and an activity inside it
  is named after it (`Warehouse.Pack`).
- The condition of an `if` is the `headlabel` of the arrow into the branch.
  Each way out is an edge with its own `label`.

  ```plantuml
  @startuml
  (*) --> "Check order"
  if "in stock?" then
    -->[yes] "Ship"
  else
    -->[no] "Refund"
  endif
  partition Warehouse {
    "Ship" --> "Pack"
  }
  "Pack" --> (*)
  "Refund" --> (*)
  @enduml
  ```

  ```dot
  subgraph "cluster_Warehouse" {
    graph [label="Warehouse", type="partition", alias="Warehouse", line="8", …];
    "Warehouse.Pack" [label="Pack", type="activity", alias="Pack", package="Warehouse", line="9", …];
  }
  "start" [label="start", type="start", alias="start", line="2", …];
  "Check order" [label="Check order", type="activity", alias="Check order", line="2", …];
  "#4" [type="branch", alias="#4", line="3", …];
  "Check order" -> "#4" [headlabel="in stock?", type="dependency", line="3", …];
  "#4" -> "Ship" [label="yes", type="dependency", line="4", …];
  "Ship" -> "Warehouse.Pack" [type="dependency", line="9", …];
  ```

#### Activity diagrams

The newer activity syntax (`:step;`, `start`, `if … endif`). It is laid out
as tiles, not as a graph, and its arrows do not name their ends. The export
reads the graph from where things are on the page.

- A **step** is a node, named by its text. `type` says what it is:
  `activity`, `start`, `stop`, `end`, `branch` (the diamond of an `if`, a
  `while` or a `repeat while`, with its test as `label`), `merge` (the
  diamond where ways meet, and the one `repeat` starts at), `bar` (`fork`,
  `split` and their ends) or `connector` (`(A)`).
- A step that shows no text is named by what it is: `start`, `stop`, `end`,
  `merge`, `repeat`, `fork`, `join`, `split`. Two steps of the same name are
  told apart with a number (`log`, `log#2`), which stays the same only while
  the source does.
- An **arrow** is an edge of type `flow` from the step it leaves to the step
  it leads to, with the text the author gave it (`-> text;`) as `label`.
- Arrows that **join** are an edge each. The ways out of an `elseif` chain
  meet on a line and leave it as one arrow, a `break` joins the way out of
  its loop, the cases of a `switch` leave from one line, and a `goto` jumps
  to the way into its label. Each edge has its whole route in `pos`. A piece
  that several share is drawn once, with one of them, and so is its text.
- An arrow that **leads to no step** is drawn on the page and is no edge: the
  way out of an `if` or a `while` that ends the diagram, or the way in where
  there is no `start`.
- The texts beside a diamond (`yes`, `no`) are drawn with its node. They are
  no labels of the edges that leave it.
- A **partition** is a cluster of type `partition` (`group` for a `group`),
  named by its title, around the steps that stand inside its frame.
- A **swimlane** is a cluster of type `swimlane`, named by its title, with
  its steps and partitions. The lines between the lanes are on the page. A
  single swimlane is not drawn, and is no cluster.
- A **note** is a node of type `note`, named `note`, with its text as
  `label`. Where its outline points at a step, the two are linked as in the
  other diagrams (see Notes below): the edge has its route and no drawing.
- Nodes and edges have no `line`: the layout does not keep where in the
  source a step was written.

  ```plantuml
  @startuml
  |Sales|
  start
  :Check order;
  if (in stock?) then (yes)
    |Warehouse|
    partition Dispatch {
      :Pack;
      -> labelled;
      :Ship;
    }
  else (no)
    |Sales|
    :Refund;
    note right: by **card**
  endif
  stop
  @enduml
  ```

  ```dot
  subgraph "cluster_Sales" {
    graph [label="Sales", type="swimlane", …];
    "start" [type="start", …];
    "Check order" [label="Check order", type="activity", …];
    "in stock?" [label="in stock?", type="branch", …];
    "note" [label="by card", type="note", …];
    "Refund" [label="Refund", type="activity", …];
    "merge" [type="merge", …];
    "stop" [type="stop", …];
  }
  subgraph "cluster_Warehouse" {
    graph [label="Warehouse", type="swimlane", …];
    subgraph "cluster_Dispatch" {
      graph [label="Dispatch", type="partition", …];
      "Pack" [label="Pack", type="activity", …];
      "Ship" [label="Ship", type="activity", …];
    }
  }
  "start" -> "Check order" [type="flow", …];
  "in stock?" -> "Refund" [type="flow", …];
  "Refund" -> "merge" [type="flow", …];
  "Check order" -> "in stock?" [type="flow", …];
  "merge" -> "stop" [type="flow", …];
  "Pack" -> "Ship" [label="labelled", type="flow", …];
  "in stock?" -> "Pack" [type="flow", …];
  "Ship" -> "merge" [type="flow", …];
  ```

#### Sequence diagrams

A sequence diagram is not laid out as a graph, but it reads as one: who
talks, and what they say, in order.

- A **participant** is a node, named by its code (`Orders` for
  `participant "Order service" as Orders`). `type` is its kind:
  `participant`, `actor`, `boundary`, `control`, `entity`, `database`,
  `collections` or `queue`. Its head, its lifeline and its foot are drawn
  with it, and its box is the whole column.
- A **message** is an edge from its sender to its receiver, with its text as
  `label` (after its number, under `autonumber`) and `type="message"`. The
  edges are in the order of the source, so the file reads from top to bottom
  as the diagram does. A message to itself is a loop. `dir="both"` says that
  the arrow has a mark at both ends.
- A message from or to the **outside** (`[->`, `->]`, `?->`) ends at a node
  with no drawing, named `[` for the left side and `]` for the right.
- A **box** is a cluster of type `box`, named by its title, or `box` when it
  has none. A box in a box is a cluster in a cluster.
- Notes, `alt` / `loop` / `group` frames, dividers, `ref`, delays and
  activation bars are drawn on the page. They zoom with the rest, and are no
  nodes. So are the further arrows of a message to several receivers
  (`A -> B & C`): the edge is the one to the first.
- `newpage` gives one graph for each page, with every participant on each.

  ```plantuml
  @startuml
  actor User
  box "Back end"
  participant "Order service" as Orders
  database Store
  end box
  [-> User : open
  User -> Orders : place order
  Orders -> Store : save
  Store --> Orders : saved
  Orders --> User : done
  @enduml
  ```

  ```dot
  subgraph "cluster_Back end" {
    graph [label="Back end", type="box", …];
    "Orders" [label="Order service", type="participant", alias="Orders", line="4", …];
    "Store" [label="Store", type="database", alias="Store", line="5", …];
  }
  "User" [label="User", type="actor", alias="User", line="2", …];
  "[" [shape="none", style="invis", label="", …];
  "[" -> "User" [label="open", type="message", line="7", …];
  "User" -> "Orders" [label="place order", type="message", line="8", …];
  "Orders" -> "Store" [label="save", type="message", line="9", …];
  "Store" -> "Orders" [label="saved", type="message", line="10", …];
  "Orders" -> "User" [label="done", type="message", line="11", …];
  ```

#### Notes

A **note** is a node. Its `type` is `note` and its `label` is its text, so a
search finds it. A note that the source names (`note "…" as N`) has that
name; any other has one the engine makes (`GMN<n>`), which stays the same
only while the source does.

The line between a note and its element is an edge, with `type` and `line`
as any link has. Where the SVG draws that line as part of the note's own
outline (a note with one link), the edge has its route in `pos` and no
`_draw_`: the node of the note draws it.

A note on a link (`note on link`) is drawn with the link, in the edge's
`_ldraw_`. It is no node and has no edge of its own.

Two engines differ. In an activity diagram every note is named `note`, and
is linked to its step only where its outline points at one. In a sequence
diagram a note is drawn on the page.

#### Title, legend and other page parts

Title, header, footer, caption, legend and mainframe are drawn on the page:
their steps are in the `_draw_` of the graph, where the SVG has them. They
are no nodes, and a search does not find their text. The diagram stands
inside them, so `pos` of every node and edge counts from the corner of the
whole page, and `bb` is the whole page: everything drawn is inside it.

- A style of the page (`document { Margin … }`), a border of the diagram and
  a warning banner are drawn the same way.
- `scale` and `skinparam dpi` change nothing. The xdot is the diagram at its
  own size; a viewer zooms.
- A theme, `skinparam monochrome` and the handwritten style show as in the
  SVG, in the diagram and in the page parts.

#### Images

A sprite or an `<img>` that the SVG holds as an `<image>` is an xdot `I`
step: `I x y w h n -name`, with `x`, `y` the lower left corner and `w`, `h`
the size the image is drawn at, which need not be the size of its raster. The
step does not hold the image. `name` is an attribute of the graph,
`_image_<n>_`, whose value is the image as a `data:` URI:

```dot
graph [_image_0_="data:image/png;base64,…", bb="…", xdotversion="1.7", _draw_="…"];
"api" [_ldraw_="… I 40 120 48 48 9 -_image_0_ "];
```

- `n` counts from 0 in the order the images are first drawn. Two images are
  one when their data is the same text, so a sprite drawn 200 times in one
  colour is stored once (an 18 kB file where the data in every step would
  make it 97 kB), and the same sprite in two tints twice.
- The media type is that of the SVG's `<image>`: `image/png` for a sprite and
  a PNG, `image/svg+xml` for an SVG document.
- The file never holds a URL or a path. An `<img>` the SVG does not show (a
  URL, a file, data that does not decode) is the text the SVG draws in its
  place, such as `(Cannot decode: https://…)`.
- An SVG sprite is drawn as its shapes, as in the SVG, and is no image.

#### Attributes

An attribute is written only when it has a value.

| Attribute | On | Value |
| --- | --- | --- |
| `label` | node, edge | the text as it is drawn, without the Creole markup; the formatted text is in the drawing |
| `taillabel`, `headlabel` | edge | the text at the first and at the second element: qualifier, quantifier and role, each on a line |
| `type` | node | the keyword the element was declared with: `component`, `actor`, `database`, `class`, …; for a state diagram, the words under "State diagrams" |
| `description` | node | the lines a state shows under its name, without the Creole markup |
| `fields`, `methods` | node | the members a class or an object shows, one a line, without the Creole markup ("Class and object diagrams") |
| `generic` | node | the parameter of a generic class |
| `type` | edge | the kind of link, as the SVG's `data-link-type`: `dependency`, `association`, `extension`, … |
| `alias` | node | the name the source uses for the element |
| `stereotype` | node | the stereotypes without `<<` `>>`, separated by a space |
| `package` | node | the path of the package that holds the element |
| `dir` | edge | `back` when the arrowhead is at the first element, `both` for one at each end, `none` for no arrowhead; not written for an arrowhead at the second element |
| `URL`, `tooltip` | node, edge | the link of `[[…]]` and its tooltip |
| `line` | node, edge | the line of `source` that made it, from 1. For what an `!include` or a procedure adds, the line of the `!include` or of the call |
| `fillcolor`, `fontcolor` | node | the back and the text colour the source gives, as `#rrggbb` or `#rrggbbaa`, never as a name |
| `color` | node, edge | the line colour the source gives, in the same form |

A text value follows Graphviz's
[`escString`](https://graphviz.org/docs/attr-types/escString/): a line break
is written `\n` and a backslash `\\`. `shape` and `style` are hints for a
viewer that draws no `_draw_`; they are not part of this list and can change.

### `renderXdot`

```ts
function renderXdot(source: string, options?: RenderOptions): Promise<XdotResult>;
```

The async sibling, as `render` is to `renderSync`: it fetches the block's
`!include`s first.

### `renderXdotPagesSync` and `renderXdotPages`

```ts
function renderXdotPagesSync(source: string, options?: RenderOptions): XdotResult[];
function renderXdotPages(source: string, options?: RenderOptions): Promise<XdotResult[]>;
```

Every page of the first block, in page order: the pages that
`renderPagesSync` and `renderPages` return for the same source, each as a
graph. `renderXdotSync` is the first element.

- A block that gives no graph is one result: an `error`, or `unsupported`
  for a diagram type that is not drawn as a graph.
- A sequence diagram with two `newpage` lines is three SVGs and three
  graphs.
- A component, deployment or use case diagram is one page. `newpage` in one
  starts a new diagram, of which PlantUML draws the first only, and so do
  the SVG functions and these.

### `renderXdotAll`

```ts
function renderXdotAll(source: string, options?: RenderOptions): Promise<XdotResult[]>;
```

Every `@start…@end` block of `source`, in order: the blocks that `renderAll`
returns, each as the result `renderXdot` gives for it, with its first page.

- Each block is read on its own, with its own includes, theme and styles. A
  block that fails is an `error` result at its place, and the other blocks
  are not lost.
- `line` counts in the whole source, in an `error` and in the `line`
  attributes of a graph.
- A source with no closed block gives `[]`, as `renderAll` does.

```ts
const results = await renderXdotAll(await readFile('diagrams.puml', 'utf8'));
results.forEach((result, index) => {
  if (result.kind === 'graph') console.log(index, result.nodes, result.edges);
  else if (result.kind === 'error') console.error(index, result.line, result.message);
});
```

### `XdotResult`

```ts
type XdotResult =
  | { kind: 'graph'; xdot: string; nodes: number; edges: number }
  | { kind: 'unsupported'; diagramType: DiagramType }
  | { kind: 'error'; reason: 'source' | 'include' | 'internal'; message: string; line?: number };
```

No xdot function throws for a bad source. The result says what there is:

| `kind` | Meaning | What a caller can do |
|---|---|---|
| `graph` | `xdot` is the text; `nodes` counts the elements written as nodes (a package is a cluster, and its helper node is not counted) and `edges` the links | open or save it |
| `unsupported` | `diagramType` is not drawn as a graph (a mind map, say). Known before layout, so it is quick | show the SVG of `render` instead |
| `error` | `reason` is `source` (the author's text), `include` (an include could not be read) or `internal` (a fault of this library, a source that is not a string, or a missing `options.elk`) | show `message`, at `line` when there is one, or the error page of `render` |

The cases at the edges:

- **An empty diagram is a graph with no nodes**, not an error: a block with
  no line, or with only blank lines, comments or variables.
- **`@startdot` is `unsupported`**, with `diagramType: 'dot'`, whatever the
  block holds. It is the author's own DOT, which a viewer can open as it is.
- **A start word that no engine takes** (`@startditaa`) is `unsupported`
  with `diagramType: 'unknown'`.
- **`!pragma layout elk`** is exported at ELK's positions. `renderXdot` loads
  ELK itself; `renderXdotSync` needs `options.elk`, as `renderSync` does, and
  is an `internal` error that says so without it.
- **A syntax error is an `error`** for every diagram type, also one that is
  not drawn as a graph.

`line` counts from 1 in the source that was passed in, the text before the
block included. It is always a line of that source:

| The fault is | `line` is |
|---|---|
| on a line of the source | that line; the one that the error page of `render` names |
| in an included file, at any depth | the line of the source with the `!include` |
| in a theme | the line with the `!theme`; for the theme of `options.theme`, the `@start` line |
| in the body of a procedure or a function | the line that calls it |
| in the body of a `!while` or `!foreach` | the line of the body |
| an include that cannot be read | the line with the `!include`, or the one that leads to it |
| a block with no `@end` line | the line with the `@start` |
| no `@start` line at all, or a fault of the library | absent |

A result is plain data. It survives `structuredClone` and `JSON.stringify`,
so it can be posted from a worker or sent to another process:

```ts
// worker.ts
import { renderXdot } from '@knowvah/plantuml-engine';

self.onmessage = async (event: MessageEvent<string>) => {
  self.postMessage(await renderXdot(event.data));
};
```

A large diagram is slow in layout, not in the export, and a layout cannot be
cancelled. To cancel, run the call in a worker and end the worker.

## `RenderOptions`

```ts
interface RenderOptions {
  theme?: 'default' | 'dark' | 'sketchy' | 'monochrome' | Partial<Theme>;
  measurer?: StringMeasurer;
  maxWidth?: number;
  fetcher?: IncludeFetcher;
  includeStore?: IncludeStore;
  stdlibRegistry?: StdlibRegistry;
  onWarning?: (message: string) => void;
  sprites?: readonly string[];
  assetStore?: AssetStore;
  allowJavascriptInLink?: boolean;
  securityProfile?: SecurityProfile;
  urlAllowlist?: readonly string[];
  imageProvider?: ImageProvider;
  filename?: string;
}
```

- **`theme`** — a theme name, or a partial theme object. Both become lines
  inserted right after `@start`, as upstream's `--theme` does, so the
  `!theme`, `skinparam` and `<style>` lines of `source` win (see
  [Theme resolution](#theme-and-skinparam-resolution) below). A name is trusted
  as `source` is: `'x from <url>'`, or a name that is neither bundled nor
  registered, makes `render()` fetch a file and run it. If your users choose the
  name, check it against a list of your own (see
  [Security](https://github.com/knowvah/plantuml-engine#security)).
- **`measurer`** — override the text measurer for this render. See
  [The measurer seam](#the-measurer-seam).
- **`maxWidth`** — optional layout width constraint (diagram-type dependent).
- **`fetcher`** — override how `!include` urls and paths are read. Only consulted
  by `render()`/`renderAll()`/`prepareIncludeStore()`, never `renderSync()`
  (which cannot fetch). See [The include-resolver seam](#the-include-resolver-seam).
- **`includeStore`** — pre-populated include content (`path -> source`),
  read *synchronously*. The only way `renderSync`/`renderPagesSync` resolve
  `!include`s at all; for `render()`/`renderAll()` it is a base the fetcher
  layers on top of, never mutated. Also how a stdlib bundle set built with
  `withStdlib()` reaches the interpreter. See [The stdlib seam](#the-stdlib-seam).
- **`stdlibRegistry`** — lazily-loaded stdlib bundles for `!include
  <bundle/thing>`, built with `stdlibRegistry()`. Consulted only after
  `includeStore` misses. `render()`/`renderAll()` only.
- **`onWarning`** — called once per recoverable degradation this render hit:
  a sprite `$name` redefinition or an unresolved jar-bundle sprite
  (`core/sprite-commands.ts`), or a YAML `KEY_AND_FOLDED_STYLE` (`>`) value
  this port doesn't implement and drops to an empty string. Also called for a
  `theme` that is neither a name nor an object, for a name that cannot be
  written on a `!theme` line, for each part of a `theme` object that is left out
  (a value that could break out of its line, a field or an element that does not
  exist, a value of the wrong type) and for a colour PlantUML does not know. Not
  called for a theme that cannot be loaded: the diagram then is an error page. A message names the field, never its
  value. Free when
  omitted — no warning collection happens, and nothing is ever written to
  `console.*` on this channel.
- **`sprites`** — extra `<$name>` sprite names to prefetch that a source
  scan can't see (e.g. names built by a macro). Consumed by the per-sprite
  prefetch scan alongside `spriteSplitStdlib`.
- **`assetStore`** — pre-populated vendored binary/text assets (the
  jar-internal `/sprites/**` bundle, Twemoji artwork), read synchronously
  like `includeStore`. A miss degrades to the caller's existing fallback
  (a literal `«label»`, a platform-glyph emoji run) rather than throwing.
  See [The asset seam](#the-asset-seam).
- **`allowJavascriptInLink`** — default `false`. When `false` (the
  default), a `[[javascript:…]]` link target keeps its `<a>` element and
  title but gets `href=""`, matching the jar's default
  (`PLANTUML_ALLOW_JAVASCRIPT_IN_LINK=false`, `SecurityUtils.java:197-200`).
  Set `true` only when you trust every diagram source this render will
  ever see — the whole point of the default is that diagram source is
  often not trusted.
- **`securityProfile`** — which `!include http(s)://…` targets `render()`
  may fetch, and how long any one fetch may take. One of
  `SecurityProfile.SANDBOX` (no URL access), `.ALLOWLIST` (only
  `urlAllowlist` prefixes), `.INTERNET` (public hosts, ports 80/443),
  `.INTERNET_WITH_DOTSVG` (same URL rule as `INTERNET`), `.LEGACY`
  (default — public hosts, any port), or `.INSECURE` (any URL, internal
  addresses included). Default `'LEGACY'`, upstream's own default. A
  server rendering untrusted diagram source should pass `'INTERNET'`,
  `'ALLOWLIST'`, or `'SANDBOX'` — see [Security](#security) below.
- **`urlAllowlist`** — URL prefixes always allowed (every profile except
  `SANDBOX`), and the *only* ones allowed under `ALLOWLIST`.
- **`imageProvider`** — fetches remote images (`<img:https://…>`) for
  `render()`/`renderAll()`/`renderPages()`; `renderSync()` never fetches.
  Gated by `securityProfile`. Ready-made providers live in
  `@knowvah/plantuml-engine/image-providers`; see [Remote images](/guide/image-providers).
- **`filename`** — the source file name that the `%filename()` builtin
  reports (`Defines.java:89-94`).

`Theme`, `StringMeasurer`, `IncludeFetcher`, `IncludeStore`, `StdlibRegistry`,
and `AssetStore` are not exported from the package root — they are
structurally-typed interfaces (except `IncludeFetcher`, a function type), so
a caller can satisfy them with a plain object or function of the matching
shape without importing the type.

## `assembleSvg`

```ts
function assembleSvg(fragment: AssembledSvg): string;
```

The single central document-assembly choke point every render path funnels
through after layout: takes an already-laid-out diagram fragment and
produces the final SVG string (background/border rect splice, single
content `<g>` wrap, `data-diagram-type` stamp). `AssembledSvg` is an
internal type (not exported); this function is exported primarily so the
render pipeline's own internal call sites can reach it across module
boundaries — most consumers only ever need `render`/`renderSync`/`renderAll`
and never construct an `AssembledSvg` themselves.

## The measurer seam

Every layout engine receives a text measurer instead of touching the DOM or
`fs` directly, so measurement can be swapped per environment:

```ts
interface FontSpec {
  family: string;
  size: number;
  weight?: 'normal' | 'bold';
  style?: 'normal' | 'italic';
}

interface StringMeasurer {
  measure(text: string, font: FontSpec): { width: number; height: number };
  getDescent(font: FontSpec, text: string): number;
}
```

If `options.measurer` is omitted, plantuml-engine picks a default per diagram
type:

- **Description diagrams** (component, usecase, node, deployment, …) default
  to the jar-calibrated measurer, since their rendering metrics are tuned
  against upstream's exact text emission.
- **Every other diagram type** defaults to a single, lazily-created,
  process-wide `CanvasMeasurer` instance shared across every render (its
  8192-entry text+font measurement cache is safe to share: a cache hit for a
  given text+font pair is the same measurement regardless of which diagram
  asked for it). It uses the DOM `<canvas>` 2D context when available,
  falling back to `FormulaMeasurer` (a formula-based estimate, no DOM) when
  canvas construction fails — e.g. under Node or during SSR. That fallback
  choice is cached too, process-wide, the first time it happens.

Pass `options.measurer` explicitly to force a specific measurer (or a custom
implementation) regardless of diagram type, environment, or the shared
default's cache.

## The include-resolver seam

```ts
type IncludeFetcher = (url: string) => Promise<string>;

function prepareIncludeStore(
  source: string,
  options?: IncludeWarmupOptions, // a RenderOptions satisfies this
): Promise<IncludeStore>;
```

`render()`, `renderPages()`, and `renderAll()` call `prepareIncludeStore()`
internally before parsing, walking the `!include`/`!includesub`/`!theme`
targets in `source`, and the `!theme` of `options.theme`, transitively (a bundle's own `!include <bundle/thing>` lines
are followed too) and filling an `IncludeStore` the synchronous interpreter reads from — never
splicing fetched text back into `source` itself, so conditionals around an
`!include` still see it as one line.

When you call it yourself before `renderSync()`, give it the options that hold
the `theme`, so that a theme which is not bundled is fetched too, and pass on
the store it returns:

```ts
const options: RenderOptions = { theme, fetcher };
const includeStore = await prepareIncludeStore(source, options);
const svg = renderSync(source, { ...options, includeStore });
```

`IncludeWarmupOptions` does not declare `theme`, so TypeScript refuses it in an
object literal: pass a variable, as here.

### Where a target is looked up

A target resolves in the folder of the file that names it, as in the jar. Its key
in the store is the path from the folder of the diagram:

| Named in | Written | Key |
|---|---|---|
| the diagram | `lib/a.puml` | `lib/a.puml` |
| the diagram | `./a.puml` | `./a.puml`, then `a.puml` |
| `lib/a.puml` | `b.puml` | `lib/b.puml` |
| `lib/a.puml` | `../c.puml` | `c.puml` |
| anywhere | `/shared/a.puml`, `~/a.puml` | as written |
| anywhere | `::a.puml` | `a.puml`, beside the diagram, then `::a.puml` |
| anywhere | `https://example.com/a.puml` | as written |
| anywhere | `repo:a.puml`, a scheme of your own | as written |

A scheme is a letter, then letters, digits, `+`, `-` or `.`, then one colon. It has
at least two characters, so `c:/a.puml` is a path.

Your fetcher is asked for the first key only: `./a.puml`, never `a.puml`.

::: warning Changed in 0.3
Up to 0.2 a key was the target as written. `!include b.puml` in `lib/a.puml` was the
key `b.puml`, and is `lib/b.puml` now. The old key no longer answers. To move a
store, key each file by its path from the folder of the diagram. The message of an
include that fails lists the keys that were tried.
:::

A url and a `!theme` do not move the folder: a relative target in their text
resolves where the `!include` or `!theme` line stands.

`!import arch.zip` adds an archive, which is searched after the folder. The
library reads no zip files, so supply the entries under the path of the archive. An
archive whose file name is already imported is left out, whatever its folder:

```ts
const files = new Map([
  ['arch.zip/lib/a.puml', 'participant A\n!include ../c.puml'],
  ['arch.zip/c.puml', 'participant C'],
]);
const includeStore = { get: (key: string) => files.get(key), has: (key: string) => files.has(key) };
renderSync('@startuml\n!import arch.zip\n!include lib/a.puml\n@enduml', { includeStore });
```

A fetcher is asked for an entry in the same way, `arch.zip/lib/a.puml`, and never for
`arch.zip`. One that reads a folder finds no such file, so it must read the archive
itself, or the entries must come from the store.

A relative target inside a stdlib file is a special case:

- In a file reached by `!include <bundle/thing>`, it is never fetched. The jar
  looks it up inside the library (`InputFileStdlib#getParentFolder`), where no
  file exists. In a bundle of your own, name the file as `<bundle/path>`.
- In a theme that your source names with `!theme x from <bundle/path>`, it is
  fetched, because the jar looks it up in the folder of the `!theme` line.

### What `render()` cannot prefetch

The walk reads the text and computes nothing. It cannot know what `!include $file`
names, nor see a file that only `puml.read` opens. Supply such a file yourself:

```ts
const files = new Map([['lib.puml', 'participant A']]);
const includeStore = { get: (key: string) => files.get(key), has: (key: string) => files.has(key) };
await render('@startuml\n!$file = "lib.puml"\n!include $file\n@enduml', { includeStore });
```

The fetcher may still be asked for `$file`, as written, because a path may hold
such characters. The default fetcher resolves that against the page, so your server
may see a request for `/$file`. That failure does not reject. Neither does one of a
`!theme` target, or of anything below it. If the diagram needs the file, the drawn
error page reports it. This also holds for a `$name` that is misspelt.

### What to expect of the requests

- A target may have several places: its own folder, the folder of each file that
  may call the procedure around it, and each archive. The places are tried in order
  until one answers, so a rejection for the earlier ones is normal.
- The first failure in document order is reported, after every request has settled.
  A request that hangs delays it to the timeout of the security profile.
- The walk stops 100 files deep, and at 1000 files, with an `IncludeResolveError`.
  Files of a stdlib bundle do not count. Both limits are fixed.

### Preparing a store yourself

Call `prepareIncludeStore()` yourself to use `renderSync()`/
`renderPagesSync()` with sources that have includes:

```ts
const includeStore = await prepareIncludeStore(source, { stdlibRegistry });
const svg = renderSync(source, { includeStore });
```

- **`options.fetcher`** — resolves one target: a URL as written, or a path from
  the folder of the diagram such as `lib/shared.puml`. A URL has already passed the
  `options.securityProfile` gate, and so has a path that `fetch` would resolve
  to another host, such as `//host/x.puml`. That gate (and the profile's timeout)
  applies BEFORE any fetcher runs, built-in or caller-supplied — a
  caller-supplied fetcher is never invoked for a URL the profile refuses.
  A path is not gated, and it comes from the source: it may be `../x.puml` or
  `/etc/x`. **A fetcher that reads files must refuse a path outside the folder that
  it serves.**
  Defaults to a built-in `fetch`-based fetcher.
- **`options.includeStore`** — content the caller already has; never
  fetched, never mutated, copied into the result. The only channel for
  PlantUML-stdlib `<bundle/thing>` content built with `withStdlib()` (see
  [The stdlib seam](#the-stdlib-seam)).
- **`options.stdlibRegistry`** — lazily-loaded stdlib bundles, consulted
  only after `includeStore` misses on both its ordinary and
  `<bundle/thing>` channels.
- **`options.sprites`** — extra `<$name>` sprite names to prefetch that a
  text scan of `source` can't see.
- **`options.securityProfile`** / **`options.urlAllowlist`** — see
  `RenderOptions` above; identical fields, since `RenderOptions` satisfies
  `IncludeWarmupOptions`.

There is **no filesystem or PlantUML-stdlib resolution built into the
default fetcher** — it passes each url and each path to `fetch`. Stdlib resolution is opt-in and requires a host
to supply bundle data (see below); a Node host wanting local-file
`!include` support supplies its own `options.fetcher` reading from
`node:fs`.

### Errors

Every one of these is exported from the package root:

| Error | Thrown when |
|---|---|
| `CspIncludeError` | A CSP `connect-src` policy blocked the fetch (browser only). Carries `url`/`requiredDirective`. |
| `CorsIncludeError` | A CORS failure prevented the fetch (inferred from URL patterns; browsers hide the detail). Carries `url`. |
| `IncludeResolveError` | Include resolution failed for any other reason (HTTP error, network failure, security-profile refusal, timeout, a path that names no file, one of the two limits above). Carries `url`. |
| `CircularIncludeError` | An `!include file` with no `!selector` names a file that is above it in the chain. Carries `url`/`chain`. |
| `StdlibNotBundledError` | `!include <bundle/thing>` named a bundle no `includeStore`/`stdlibRegistry` supplies — this library vendors no stdlib content itself. Carries `bundle`/`registrySupplied`. |
| `StdlibChunkLoadError` | A bundle WAS registered with `stdlibRegistry()` but its `import()` thunk rejected (bad CDN path, offline, broken bundler output). Carries `bundle`. |
| `StdlibResourceFetchError` | A `remoteStdlib`/`spriteSplitStdlib` bundle's manifest listed a key, but the per-resource network fetch for it failed. Carries `bundle`/`key`/`url`. |
| `SpriteNotBundledError` | A `<$name>` reference (or a `RenderOptions.sprites` entry) named a sprite absent from a sprite-split bundle's manifest. Carries `bundle`/`sprite`. |

## The stdlib seam

PlantUML's bundled stdlib (`!include <bundle/thing>`, e.g. `!include
<c4/C4_Context.puml>`) resolves only when a host supplies bundle content —
this library vendors none itself. Three ways to supply it, composable:

```ts
// Eager: every bundle's files already in hand (e.g. from
// @knowvah/plantuml-stdlib*).
function stdlibStore(...bundles: readonly BundleData[]): StdlibStore;
function withStdlib(base: IncludeStore, stdlib: StdlibStore): IncludeStore;

// Lazy, chunk-per-bundle: pay for a bundle's ~MB only when a diagram
// actually references it.
function stdlibRegistry(
  entries: Readonly<Record<string, () => Promise<unknown>>>,
): StdlibRegistry;

// Lazy, resource-per-file: pay for the one .puml file a diagram
// references, not the whole bundle.
function remoteStdlib(options: {
  manifest: StdlibRemoteManifest;
  baseUrl: string;
  fetcher?: IncludeFetcher;
  timeoutMs?: number; // default 60000 (the default security profile's LEGACY timeout)
}): RemoteBundle;

// Lazy, sprite-per-name: an even finer grain of remoteStdlib for a
// sprite-only bundle (e.g. bootstrap icons) — a diagram pays for the
// sprites it names, not every sprite the bundle ships.
function spriteSplitStdlib(options: {
  manifest: SpriteSplitManifest;
  baseUrl: string;
  fetcher?: IncludeFetcher;
}): RemoteBundle;
```

- `stdlibStore()` + `withStdlib()` → pass the result as `options.includeStore`.
- `stdlibRegistry()` → pass the result as `options.stdlibRegistry`.
- `remoteStdlib()`/`spriteSplitStdlib()` produce a `RemoteBundle`, which is
  itself a valid `stdlibRegistry()` entry's resolved value (register it
  under a bundle name via a thunk).

`BundleData`, `StdlibStore`, `StdlibRegistry`, `StdlibRemoteManifest`, and
`RemoteBundle` are exported types describing these shapes; none needs to be
constructed by hand for the common case of consuming a published
`@knowvah/plantuml-stdlib*` package.

## The asset seam

```ts
interface AssetPayload {
  bytes: Uint8Array;
  mimeType: string; // e.g. 'image/svg+xml', 'image/png'
}

interface AssetStore {
  get(key: string): AssetPayload | undefined;
  has(key: string): boolean;
}

function combineAssetStores(...stores: readonly AssetStore[]): AssetStore;
```

The synchronous channel for vendored binary/text assets that `renderSync`
needs before layout can proceed: the jar-internal `/sprites/**` bundle
(`sprite $name jar:...`) and Twemoji artwork (`<:name:>` emoji). Pass a
store as `options.assetStore`; a miss degrades to the existing fallback
(a literal `«label»`, a platform-glyph emoji run) rather than throwing.
Each asset family owns its own key scheme — this seam only fixes the
shape and the synchronous contract. `combineAssetStores()` layers several
stores (e.g. a sprite store and an emoji store) into one, first-match-wins.

## Theme and skinparam resolution

Styling is applied in the order it is declared, and the later declaration
wins:

1. **The default skin.**
2. **`options.theme`**, as lines right after `@start`. A name is
   `!theme <name>`, except `'default'` (no line), `'dark'`
   (`skinparam mode dark`) and `'monochrome'` (`skinparam monochrome true`).
   An object is the `skinparam` and `<style>` lines that mean the same as its
   fields.
3. **The source's own** `!theme`, `skinparam` and `<style>` lines, in the
   order they are written.

So the source always wins over the caller. The exceptions are the few fields
that no PlantUML line can express, such as `sequence.participantGap`: they are
applied last.

The [README](https://github.com/knowvah/plantuml-engine#the-theme-option)
lists which values an object takes, the TypeScript casts, and what a theme
does to a YAML header, an empty block and a nested `{{ }}` diagram.
