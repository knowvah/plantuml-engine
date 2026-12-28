# `readGraph` does not say which subgraph holds a node

**Impact:** none on output. `plantuml-engine` writes a package as a cluster in its xdot
output (ADR-004, #423), and its tests must read back which cluster each node is in. The
public reader of `@knowvah/dot-engine` 2.21.0 cannot answer that, so the tests walk the
graph model. Found 2026-12-27.

**What exists.** `readGraph` (`@knowvah/dot-engine/api`) gives `nodes()`, `edges()` and
`subgraphs()`. A `SubgraphView` has `index`, `name`, `parent` and `attributes()`; a
`NodeView` has `index`, `name`, `htmlName`, `attributes()` and `position()`
(`dist/api/read-graph.d.ts`).

**The gap.** Neither view joins the two: a subgraph does not list its nodes, and a node
does not name its subgraph. A reader that wants the tree of an xdot file, as a viewer
does for its outline, has to leave the public API.

**What would close this:** the nodes of a subgraph on `SubgraphView`, or the index of the
innermost subgraph on `NodeView`. The choice is dot-engine's to make.

## What plantuml-engine does until then

`tests/helpers/xdot-graph.ts#readBack` builds the tree from the model that `parse`
returns: `Graph.subgraphs` and `Graph.nodes`, both on the exported `Graph` type. A
subgraph of the model lists the nodes of the subgraphs inside it too, as cgraph does, so
the helper takes away what the subgraphs below already hold:

```ts
const g = parse('digraph { subgraph cluster_a { subgraph cluster_b { x } y } }');
[...g.subgraphs.get('cluster_a').nodes.keys()]; // ['x', 'y']
[...g.subgraphs.get('cluster_a').subgraphs.get('cluster_b').nodes.keys()]; // ['x']
```

Only test code depends on it; `src/` does not read DOT.
