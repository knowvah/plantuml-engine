## Observation: jar refuses a bad colour on a kermor group note
- **Context**: Fixing review finding 22 (state-svek-driver review, 2026-12-08)
- **Finding**: With `!pragma kermor true`, a note on a composite state with an unknown colour (`note left of G #zzz`) makes the jar emit "No such color" as an execution error at the note line (one-line and multi-line forms). The port now matches (`state-note-entities.ts` `NO_SUCH_COLOR`, score 10).
- **Impact**: The non-kermor attached-note colour behaviour differs from this and was already divergent before this mission; do not assume one path's error matches the other.
- **Confidence**: High
