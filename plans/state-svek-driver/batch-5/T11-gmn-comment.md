# T11: #275, the note link comment names `GMN<n>`

**Upstream:** `command/note/CommandFactoryNoteOnEntity.java:342` (`diagram.getUniqueSequence("GMN")`),
`net/atmp/CucaDiagram.java:759-761`, `SvekEdge.java` `drawU` (the `link <from> to <to>` comment from the entities'
codes).

**Writes:** the state renderer's link comment source (`renderer-uid.ts` or `renderer-note.ts`; T2 section 5 names
it). Move `hnh-state-two-notes` (`tests/oracle/svg-conformance/hidden-note-host.authored.test.ts:158`) to `ZERO` with
`maxComments: 0`.

## Steps

1. State already creates the note entity as `GMN<n>` (`state-note-entities.ts:104`). The comment still prints the
   AST's `__note_N` (`state-notes.ts:128`). After T9, link comments come from core `SvekEdge`'s drawing half. If they
   already print the entity code, this task is the pin move and a regression test. Otherwise, make the comment read
   the entity code, and remove `__note_N` from the comment path. The AST id may stay as an internal key.
2. Check the counter: `GMN<n>` shares `cpt1` with the other `getUniqueSequence` users. The probe's jar comment is
   `GMN7`.

## Acceptance
- Given `tests/fixtures/hidden-note-host/hnh-state-two-notes.puml`, then 0 diffs and 0 comment mismatches (jar:
  `link A to B, link GMN7 to B`).
- Given every state snapshot input, then `jar-ward.mts` exits 0.

Observability: N/A. Rollback: Reversible.
