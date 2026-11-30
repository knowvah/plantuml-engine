# T9: member #272, a hidden entity writes no `entity X` comment

**Diagnosis task** (`~/.claude/rules/diagnosis.md`): produce the mechanism, origin, causal chain and ruled-out list
before any change.

**Upstream (from the issue, re-read it):** `klimt/drawing/AbstractUGraphic.java:199-217` (a `UComment` reaches
`drawComment` before the `getParam().isHidden()` test), `svek/image/EntityImageDescription.java:292`
(`UComment("entity " + name)`). The class renderer already writes the comment for a hidden class (`class-comment-bytes`
D2): read how.

**Planning pointer, not a conclusion:** `renderer-draw-sequence.ts:193` skips a hidden leaf (`if (respectHidden &&
node.hidden === true) continue;`) before anything, comment included; `:146` does the same for containers. Upstream
draws nothing at all for a hidden **cluster** (`svek/Cluster.java:300-302`), so containers may be correct as they are.

## Steps

1. Run the 10 rows (`hidden-note-host.authored.test.ts:144-155`) with `plans/hidden-note-host/measurements/measure.mts`
   and record each one's comment mismatch.
2. Trace the comment emission in our renderer and the jar's; state the mechanism with `file:line` on both sides.
3. If the fix is in the description renderer and small, make it (comment first, then the hidden test, as
   `AbstractUGraphic#draw` orders them) and add a unit test that asserts the exact comment bytes. If it belongs to the
   entity-image layer (#303) and needs more than a local change, comment on #272 with the artifact, add `Blocked by
   #303.`, and leave the rows pinned (cms T6 precedent, journal 22).
4. Move each fixed row into `ZERO`. No conformant row may move.

## Acceptance

- Given the 10 #272 rows, then each has 0 comment mismatches and 0 diffs, or #272 carries a traced owner with the Java
  quoted.
- Given every other authored gate and the batch-close survey, then nothing moved away from the jar.

Observability: N/A. Rollback: Reversible.
