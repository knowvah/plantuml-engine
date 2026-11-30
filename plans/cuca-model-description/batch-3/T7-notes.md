# T7: notes as `NOTE` entities

**Upstream:** `command/note/CommandFactoryNote.java` (floating: `quarkInContext(false, cleanId)`, "Note already
created"), `CommandFactoryNoteOnEntity.java` (host `quarkInContext(true, cleanId)` or `getLastEntity()`,
`getUniqueSequence("GMN")`, NOTE leaf, the dashed link and its length/direction per position), the description CODE
regex at `DescriptionDiagramFactory.java` (the `RegexOr("CODE", …)` block), `CommandFactoryNoteOnLink.java`
(`getLastLink()`, "No link defined", `Link#addNote`). Core: `src/core/command/note/CommandFactoryNoteOnLink.ts`.
Precedent: `src/diagrams/state/state-note-entities.ts` (cms T8, journal 19-20).

**Replaces:** the note records' own ticks and attachment bookkeeping in `parse-state-notes.ts`, `note-grammar.ts`,
`note-dispatch.ts`; `lastEntityId` for notes.

## Steps

1. Each note form creates its `NOTE` leaf and links through the diagram, in the Java's order (the `GMN` sequence and
   the link both tick `cpt1`; check the snapshot's `creationIndex` values).
2. Bind each note record to its entity (D6). The projection lists notes from NOTE leaves in quark order and skips
   NOTE leaves among elements.
3. Note on link uses `getLastLink()` and core `Link#addNote`; check the existing core port before writing anything.
4. Behaviour moves are allowed only toward the jar: oracle each (`scripts/oracle-render.sh`) and journal it (cms
   journal 20 format). Rewrite unit tests that assert the old behaviour, journal each.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0 (or each difference journaled with the
  oracle that shows it moves toward the jar).
- Given `[A]` then `note right of A : n`, then a NOTE leaf `GMN<k>` exists and one link joins A and it, with the T3
  capture's ticks.
- Given `note "x" as N` then `N .. [A]`, then N is a NOTE leaf and the link's end is that leaf.
- Given `note on link : x` with no link before it, then our refusal and the jar's agree (oracle).

Observability: N/A. Rollback: Reversible.
