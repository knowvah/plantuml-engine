# T7: notes as NOTE leaves, tips as TIPS leaves, notes on links, `constraint on links`; `checkFinalError`

**Upstream:** `command/note/CommandFactoryNote.java` (free notes, `getUniqueSequence("GMN")`, `Note already created`),
`CommandFactoryNoteOnEntity.java` (`:300-376`: host lookup, `Not known: X` `:322`, the note link `LinkType(NONE, NONE)
.goDashed()`, lengths and direction per position), `CommandFactoryTipOnEntity.java:188-261` (`quarkInContext(true,
idShort)`, the shared `identTip` quark, `LeafType.TIPS`, the invisible link, `withRankdir`),
`CommandFactoryNoteOnLink.java` (`getLastLink`, `Link#addNote`; core port `src/core/command/note/
CommandFactoryNoteOnLink.ts`), `CommandConstraintOnLinks.java` (`getTwoLastLinks`, `constraintOnLinks`),
`classdiagram/ClassDiagram.java:74-89`, `classdiagram/AbstractEntityDiagram.java` (`packSomePackage`),
`net/atmp/CucaDiagram.java` (`applySingleStrategy`).

**Replaces:** `class-notes.ts` (`addNote`, `addFreestandingNote`, the `NoteCreationCounter`, `TipGroupSeenSet` and
`ParseState.tipGroupsSeen`), `class-note-endpoint.ts`, `class-note-target.ts`, `class-note-on-link.ts`'s attach half,
`class-note-decl-ast.ts` as the model, `class-namespace-pack.ts` (deleted: `ClassDiagram#checkFinalError` packs),
`class-magma.ts`'s copy of `applySingleStrategy` if core's links now carry the magma edges (read both first; keep
what is class-only, journal it).

## Steps

1. Free and attached notes are NOTE leaves created as the Java creates them, with their uid ticks; the attachment is
   a core `Link` through `addLink`. A named host with no entity refuses `Not known: X` where the Java does (cmde
   journal 22). Records keep note text, colours and layout fields (D6).
2. Member tips: one TIPS leaf per host and side through the `identTip` quark, its invisible link, and each tip line
   on it, as `CommandFactoryTipOnEntity` builds them. The record keeps `tipGroupPhantomIndex` only if the projection
   cannot read it from the TIPS entity's uid; journal which.
3. Notes on links call `getLastLink()` and `Link#addNote`; `constraint on links` calls `constraintOnLinks`.
4. After all lines and before projection, call `ClassDiagram#checkFinalError` (D9). Delete `class-namespace-pack.ts`
   and `normalizeSameConnectionLengths`; the projection hoists packed groups as today, driven by `Entity#isPacked`
   (cmde `description-packed-groups.ts` precedent).
5. Snapshot, authored gates, fork pin (expect `class-notes.ts`, `class-note-decl-ast.ts`, `class-note-endpoint.ts`
   CucaDiagram and `class-namespace-pack.ts` Entity to leave).

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0 beyond the journaled moves.
- Given `class A { m() }` and `note right of A::m()` twice, then one TIPS leaf exists with both tips, linked to A by
  one invisible link, with the T3 capture's ticks.
- Given `note left of nosuch`, then the parse refuses `Not known: nosuch` if the jar's oracle does.
- Given `!pragma useIntermediatePackages false` with `class a.b.C`, then `a` is packed by core and the projection
  equals the T3 capture.
- Given `A --> B` then `note on link: x`, then the note sits on that link's core `Link`.

Observability: N/A. Rollback: Reversible.
