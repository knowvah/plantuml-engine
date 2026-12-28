# `agstrcanon` is not exported: no public way to write a DOT string as dot-engine does

**Impact:** none on output today. `plantuml-engine` now writes DOT text itself, for the
xdot output (ADR-004, #418), and has to quote every name and attribute value. It carries
its own small quoting function for that (`src/core/xdot/xdot-text.ts#dotString`) because
`@knowvah/dot-engine` 2.21.0 has graphviz's canonicalizer but does not export it. Found
2026-12-27.

**What exists.** `src/render/agstrcanon.ts` ports `lib/cgraph/write.c`'s `agstrcanon` and
`agstrcanon_`: it decides whether a string needs quotes, escapes a quote, protects DOT's
keywords, and writes an HTML string between angle brackets. `render(graph, 'dot')` uses
it through `src/render/dot/agwrite.ts`.

**The gap.** None of the four entries exports it. `dist/index.d.ts`,
`dist/api/index.d.ts`, `dist/render/index.d.ts` and `dist/topfish/index.d.ts` have no name
matching `agstrcanon` or `canon`, and the package's `exports` map allows no deep import. `render(graph, 'dot')`
cannot stand in for it: it lays the graph out first, and the caller here already has a
layout and must keep it.

**What would close this:** a public function from a string to its DOT form, the one
`agwrite` uses. `agstrcanon` under its own name would do, as `agseterrf` was exported for
issue 42. The choice is dot-engine's to make.

## What plantuml-engine does until then

`dotString` always quotes, escapes a quote, and leaves every other character alone. Its
tests read the text back with `parse` and `readGraph` and compare names and values.

It also rejects a string that DOT cannot hold, and would keep that check with the export.
This part is graphviz's own behavior and not a dot-engine defect:

- The scanner takes backslashes in pairs, reads `\"` as a quote and drops a backslash
  before a line feed (`lib/cgraph/scan.l:137-142`). So a string that ends in one
  backslash has no DOT form.
- Native `dot` 16.1.2 writes such a value as text it cannot read again:

  ```sh
  echo 'digraph { a }' | gvpr -c 'N { $.label = "x\\"; }'
  # digraph {
  #         a       [label="x\"];
  # }
  echo 'digraph { a }' | gvpr -c 'N { $.label = "x\\"; }' | dot -Tcanon
  # Error: <stdin>: syntax error in line 4 scanning a quoted string (missing endquote? ...
  ```

- dot-engine 2.21.0 writes the same value the same way:
  `createGraph({ directed: true })`, `addNode('a', { label: 'x\\' })`, then
  `render(graph, 'dot')` gives `label="x\"`.
