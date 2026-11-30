# T8: notes as entities

**Upstream:** `command/note/CommandFactoryNoteOnEntity.java` (pass THREE: creates a `LeafType.NOTE` leaf and a link
to its host), `CommandFactoryNoteOnLink.java` (pass TWO: `Link#addNote`), `CommandFactoryNote.java` (a free note),
`abel/Entity.java:96-146,241-244,298-301,327-355` (the lines `state-notes.ts` and `ast-notes.ts` cite),
`abel/Link.java:106-108`, `net/atmp/CucaDiagram.java:218-228`.

**Replaces:** the note records in `ast-notes.ts`/`state-notes.ts` that copy entity behaviour, and their own ticks.

## Steps

1. Read every `Entity.java`/`Link.java`/`CucaDiagram.java` line the two files cite, and call the core method instead.
2. An attached note creates its `NOTE` leaf and its link through the diagram on pass THREE, so its tick follows every
   link (the `dss T3f` row: `state B`, `note left of B : k`, `C --> D` gives `C` `ent0002` and the note `ent0006`).
   A note on a link calls the core `Link`'s note setter on pass TWO.
3. The projection builds the AST's note list from the diagram's `NOTE` entities and their links, in the order the old
   AST had them.
4. Regenerate the fork pin: `ast-notes.ts` and `state-notes.ts` should leave it.

## Acceptance

- Given every input of the AST snapshot, when `compare` runs, then it prints 0.
- Given the `dss T3f` source above, then the note's uid is `ent0006`.
- Given `note on link` after `A --> B`, then the note is held by that `Link` and projects to the T2 capture's place.
- Given `hnh-*` rows in `tests/fixtures/hidden-note-host/`, then each keeps its pinned diff count (a note hidden with
  its single-link host, `CucaDiagram#isNoteWithSingleLinkAttachedTo`).

Observability: N/A. Rollback: Reversible.
