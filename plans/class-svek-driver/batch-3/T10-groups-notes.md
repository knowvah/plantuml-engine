# T10: groups, pragmas, notes, ports, hexagon

**Gaps:** 1, 9, 10 and 19. Members #332 and #329 get their model here.

**Upstream (pin):** `command/CommandPackage.java:204-212`; `command/CommandNamespace.java:116-122`;
`net/atmp/CucaDiagram.java:344-362` (`gotoGroup`); `command/CommandPragma.java#executeArg`;
`command/note/CommandFactoryNoteOnEntity.java:330-370`; `abel/EntityPosition.java`; the class command that creates a
hexagon leaf (find it: `USymbols.HEXAGON`).

**Writes:** `src/diagrams/class/{class-group-entities,class-group-title,class-command-containers,class-command-package,
class-command-directives,class-note-entities,class-command-notes,class-shape-leaf,class-entity-attributes}.ts`, tests.

**Read:** `src/core/cucadiagram/CucaDiagramBase.ts` (`gotoGroup`); `src/core/svek/cluster-kermor-notes.ts`;
`src/core/abel/Entity.ts` (`addNote`); description's version (dsd journal row 23);
`src/diagrams/class/class-command-directives.ts:113-165` (the pragma rules).

## Steps

1. A container passes the quark's name, or the written display, to `gotoGroup`. An entity that exists keeps its own
   display (#332). `NamespaceGeo.label` is drawn by class's cluster renderer until #302: point it at the entity's
   display, and check every row that moves against the jar.
2. Every `!pragma` reaches the core diagram's `Pragma`, with the special arms (`layout`, `svginteractive`) as now.
   Before you do, list the `PragmaKey`s core reads: each one starts to work for class here.
3. Under KERMOR, a note on a group goes to `Entity#addNote`, and creates no leaf and no link.
4. `portin` and `portout` carry their `EntityPosition`. A lone hexagon carries its `USymbol`.

## Acceptance
- Given the inputs of gaps 1, 9 and 10, when the spike runs, then all are EQUAL.
- Given #332's source, then the core group's display is `hello`, and the drawn title too.
- Given `!pragma kermor true` and a note on the top of a package, then the group's `notesTop` holds it, and the leaf
  count is unchanged.
- Given the class snapshot, then each `DIFF` is a title or a kermor row, and is jar-ward.

Observability: N/A. Rollback: Reversible.
