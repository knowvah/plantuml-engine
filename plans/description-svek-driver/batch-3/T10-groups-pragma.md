# T10: anonymous groups, `!pragma`, KERMOR notes

**Context.** Gaps 3 and 4.

**Upstream (pin):** `descdiagram/command/CommandPackageWithUSymbol.java:185-203` (no CODE ⇒ `display = null`);
`command/CommandPragma.java:106-135`; `command/note/CommandFactoryNoteOnEntity.java:322-350` (`addNote` comes before the
`GMN` tick); the archimate and multi-line group commands that share `gotoGroup`.

**Writes:** `src/diagrams/description/parse-state-entities.ts` (`enterGroupEntity`),
`src/diagrams/description/command-table-directives.ts:163-240`, `src/diagrams/description/parse-state-notes.ts`; tests beside them.

**Read:** `src/diagrams/state/state-note-entities.ts` (`addKermorGroupNote`);
`plans/state-svek-driver/decision-journal.md` row 29.

## Steps

1. An empty CODE gives the group `Display.NULL`. The AST keeps today's empty string if the renderer needs it.
2. Every `!pragma NAME VALUE` reaches `diagram.getPragma().define(...)`, `svgsize` excepted. Check each key description
   already handles: defining it must not change what a present reader does.
3. Under `kermor`, a note on a group calls `Entity#addNote` and creates no leaf and no link. Keep the AST note that
   today's drawing needs until T14.

## Acceptance
- Given `cloud {` with one node, then the core group's display is null and the cluster has no title table.
- Given `!pragma kermor on`, then `getPragma().isTrue(PragmaKey.KERMOR)` is true and the core ranksep minimum is 40.
- Given `note top of G` under kermor, then `G.getNotes(Position.TOP)` has one note and the uid counter did not tick.
- Given description's snapshot inputs, then 0 diffs.

Observability: N/A. Rollback: Reversible.
