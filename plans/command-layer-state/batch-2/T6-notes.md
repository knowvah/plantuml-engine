# T6: `CommandFactoryNote` and `CommandFactoryNoteOnEntity`

**Context.** State reads notes through five regexes and a pending machine (`state-commands-notes.ts`, `state-notes.ts`,
`state-note-multiline.ts`). It never refuses an unknown colour, and it drops note tags. A maintainer comment on #300
(2026-12-18, from #287) asks for `No such color` at the note's last line.

**Task.** Port `$J/command/note/CommandFactoryNote.java` and `CommandFactoryNoteOnEntity.java` whole into
`src/core/command/note/`:
- both patterns of each, with `TAGS1`, `STEREO`, `TAGS2`, colour and url, the bracketed form (`createMultiLine(true)`),
  and `partialPattern` with the pass from the constructor;
- `executeInternal`: the host from `CODE` or `getLastEntity()`, `Nothing to note to` (`:316`), `Not known: <id>` (`:322`), the `KERMOR` branch
  (`CommandFactoryNoteOnEntity.java:337-340`; `state-note-entities.ts:119` holds today's port), the `GMN` leaf, colours,
  stereotype, tags, the dashed link and its direction by position;
- `CommandFactoryNote`: `Note already created: <code>` (`CommandFactoryNote.java:210`).

The factories are shared by class and description later, so nothing state-specific goes in: recording is `onNote` (D4).

**Write-set:** the two files, `tests/unit/core/command/note/*.test.ts`.
**Read-set:** `src/core/command/note/CommandFactoryNoteOnLink.ts`, `src/diagrams/state/{state-commands-notes,state-notes,state-note-entities,state-note-multiline,state-note-attach}.ts`,
`.agent-notes/sne-T1b.md`.

**Decisions:** D3, D4. **Interface outputs:** the batch overview.

**Acceptance.** On a real `StateDiagram` with `state A`:
- Given `note left of A #badcol : hi`, then the result is `CommandExecutionResult.badColor()`; the same for the
  multi-line form and for `note as N2 #badcol`.
- Given `note left of A $t1 <<foo>> #pink : hi`, then a NOTE leaf exists with stereotag `t1`, stereotype `foo` and a pink
  background, linked to A.
- Given no entity yet, then `note left : hi` errors `Nothing to note to`.
- Given `note right of A {`, `hi`, `}`, then the leaf's display is `hi`.
- Given two `note "x" as N`, then the second errors `Note already created: N`.

**Observability:** N/A — no new observable operations. **Rollback:** Reversible.
