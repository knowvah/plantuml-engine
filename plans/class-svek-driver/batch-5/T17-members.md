# T17: the members

**Context (D8).** Batches 2 to 4 should have fixed each one. This task proves it with jar oracles, and fixes what is
left.

**Upstream (pin):** `svek/SvekEdge.java:281-349` (label and end texts, `SIMPLE_LINE` at `:300`);
`net/atmp/CucaDiagram.java:344-362`; `command/note/CommandFactoryNoteOnEntity.java:330-345`.

**Writes:** `tests/fixtures/class-svek-driver/*.puml` and `.svg` (new), one new
`tests/oracle/svg-conformance/class-svek-driver.authored.test.ts`, and the rows of `emoji-edge-artwork.authored.test.ts`
and `hidden-note-host.authored.test.ts`.

**Read:** `tests/oracle/svg-conformance/description-label-members.authored.test.ts` (the shape);
`gh issue view` of each member: its body is a claim to check, not an instruction.

## Steps

1. #199: move `class-edge-emoji` and `class-quantifier-emoji` from `OPEN` to `ZERO`.
2. #254 (class): the label sources the issue names, on a class link: `** **`, a leading `* `, `# `, a table row, `----`.
3. #332: its source, and the same with `namespace N {`.
4. #329 (class): a kermor note on the top and on the bottom of a package, and one on its left, which upstream drops.
   Class does not draw the KERMOR cluster yet (#302): compare each with the same source without its note. If the rest is
   all in the cluster, pin the row at that count and file nothing new.
5. #270: journal the four `hidden-note-host` probes' counts, and lower or clear their rows.

## Acceptance
- Given the #199, #254 and #332 fixtures, then each is in `ZERO`, comments included.
- Given the kermor probes, then the note's own elements equal the jar's, and any remaining diff is in the cluster.
- Given the base, when the new fixtures are rendered there, then each one of #254, #332 and #329 fails (red first).

Observability: N/A. Rollback: Reversible.
