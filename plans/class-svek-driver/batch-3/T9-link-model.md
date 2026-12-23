# T9: the link

**Gap:** 5, and what T3, T4 and T6 read from a link.

**Upstream (pin):** `classdiagram/command/CommandLinkClass.java:330-400` (`Labels`, `LinkArg`, `setPortMembers`,
`setLinkArrow`, the kals); `descdiagram/command/Labels.java`; `command/note/CommandFactoryNoteOnLink.java:143-235`;
`command/note/CommandConstraintOnLinks.java`; `abel/{Link,LinkArg}.java`.

**Writes:** `src/diagrams/class/{class-relationship-field-builder,class-link-entities,class-link-looks,
class-note-on-link}.ts`; `src/diagrams/description/link-labels.ts` moves to core with `git mv` (upstream shares
`Labels` between the two commands), and description's importers follow; tests.

**Read:** `src/diagrams/class/{class-relationship-parser,class-magic-arrow,class-relationship-ast,
class-edge-label-attach}.ts`; `src/core/abel/{Link,LinkArg}.ts`; dsd journal row 22.

## Steps

1. List what each class command sets on its core `Link` today against what the Java sets: label, quantifiers, roles,
   kals, arrow, port members, visibility modifier, stereotype, colours, note, constraint, sametail. Journal the table.
2. Set what is missing. A label's arrow goes through `Labels` to `setLinkArrow`, and the label loses it.
3. A note on a link keeps one display element per line, its position and its colours.

## Acceptance
- Given the 21 inputs of gap 5, when the spike runs, then each is EQUAL, or is a #199 emoji input whose core size equals
  the jar's DOT.
- Given `A --> B : ok >`, then the link's label is `ok` and its arrow is `DIRECT_NORMAL`.
- Given `A "x" [q1] --> [q2] B`, then `getKal1`, `getKal2` and the quantifiers equal the jar's reading of the line.
- Given description's snapshot after the move of `link-labels.ts`, then it shows 0 diffs, as does class's.

Observability: N/A. Rollback: Reversible.
