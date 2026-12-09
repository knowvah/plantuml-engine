# T12: #329, the kermor note on a state group

**Upstream:** `command/note/CommandFactoryNoteOnEntity.java:337-340`, `abel/Entity.java:139-151`,
`svek/Cluster.java:316-319` (drawing), `:415` (`getCucaNote`), `svek/EntityImageNoteLink.java`.

**Writes:**
- `src/diagrams/state/state-commands-notes.ts` (or wherever state runs `executeInternal`'s note-on-entity path): the
  KERMOR branch. A note on a group calls core `Entity#addNote` (T7), creates no `GMN` leaf and no link, and returns OK.
- The state cluster drawer (`renderer-composite-box.ts`, or where state draws a cluster): draw `getCucaNote(TOP/
  BOTTOM)` at the solved note positions (T7). Use core `EntityImageNoteLink` if it is there.
- `tests/fixtures/state/kermor-note-*.puml` with oracles (TOP, BOTTOM, RIGHT dropped), pinned at 0 in an authored
  gate.

## Steps

1. Render #329's state repro (`!pragma kermor true`, `state P { state A }`, `note top of P : …`) with
   `scripts/oracle-render.sh`. Today it shows 36 diffs. Find what remains after T7 and the branch.
2. If the remaining diffs are the kermor cluster itself (no note), that is the cluster layer's work: file it under
   #302 with the measurement. Pin the probe at its count, and journal it. The note half must still be 0 on its own
   elements.
3. The class and description halves are #336's and #335's. Comment on #329 with what landed in core and the state
   result.

## Acceptance
- Given the state repro, then 0 diffs, with comments `cluster P | link A to B` as in the jar. Or the remainder is filed
  under #302 with its mechanism, and every note element matches.
- Given `note right of P` under kermor, then no note is drawn and no leaf exists (`Entity.java:139-151` drops it).
- Given the same input without the pragma, then the output is unchanged (snapshot).

Observability: N/A. Rollback: Reversible.
