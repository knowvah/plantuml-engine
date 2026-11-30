# T1: port `AbstractEntityDiagram` into core (decisions.md D2)

**Upstream:** `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/AbstractEntityDiagram.java`
(108 lines), `abel/Entity.java:717-742` (`canBePacked`, `setPacked`), `statediagram/StateDiagram.java:56`,
`cheneer/ChenEerDiagram.java:46`.

**Writes:** `src/core/classdiagram/AbstractEntityDiagram.ts`, `tests/unit/core/classdiagram/AbstractEntityDiagram.test.ts`
(or the core test directory's existing layout), `src/diagrams/state/StateDiagram.ts`,
`src/diagrams/cheneer/ChenEerDiagram.ts`, `docs/catalog.md`.

## Steps

1. Check `docs/catalog.md` and `src/core/` for an existing `AbstractEntityDiagram` or `DiagramDescription` port. Read
   core `Entity#canBePacked`/`setPacked`/`isPacked` (`Entity.ts:424-446`) against `Entity.java:717-742` (note
   upstream's `setPacked` ignores its argument and sets `true`; mirror it).
2. Port the class whole: constructor (`:56-58`), `getDotStrings` (`:60-71`, the four fixed lines plus the
   `GRAPH_ATTRIBUTES` pragma), `getDescription` (`:72-83`; if core has no `DiagramDescription`, follow what
   `ChenEerDiagram.ts:6-14` decided and journal it), `packSomePackage` (`:85-107`: separator default `"."`, the
   `while (true)` rescan, `child.setDisplay(child.getDisplay().appendFirstLine(group.getDisplay().get(0) + sep))`,
   `group.setPacked(true)`). Check `Display#appendFirstLine` exists in core; port it under its name if not.
3. Reparent `StateDiagram` and `ChenEerDiagram` onto it; delete their `DOT_STRINGS` and `getDotStrings` copies and
   update their header comments (they say "this port has no class for" `AbstractEntityDiagram`).
4. `npm run catalog`.

## Acceptance

- Given a diagram with groups `A { B { leaf c } }` and no link touching A, when `packSomePackage` runs, then A is
  packed and B's display is `A.B` (default separator), and a second call changes nothing.
- Given the same with a link from A to c, then nothing is packed (`canBePacked`, `:729-731`).
- Given `!pragma graphattributes x=y` (the `GRAPH_ATTRIBUTES` key), then `getDotStrings()` returns the four fixed lines
  then `x=y`.
- Given the state and cheneer unit suites and every DOT-parity gate in `npm test`, then all pass unchanged.

Observability: N/A. Rollback: Reversible.
