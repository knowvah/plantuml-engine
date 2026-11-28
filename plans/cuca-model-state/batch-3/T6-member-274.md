# T6: member #274, a hidden composite changes the document size

This is diagnosis (`~/.claude/rules/diagnosis.md`): no fix before a stated mechanism with `file:line`.

**Repro:** the issue body, and `hnh-state-host-in-hidden-composite` in `tests/fixtures/hidden-note-host/`. At
planning: 8 `compareSvg` diffs, ours `viewBox 0 0 104 197`, jar `0 0 72 181`.

## Steps

1. Re-measure on the T5 tree with `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/hidden-note-host
   /tmp/cms.json` and the jar oracle (`scripts/oracle-render.sh`). T5 may already have moved it: record the number.
2. Trace upstream: how a hidden group reaches the layout. Start at `Entity#isHidden` (`Entity.java:429-441`), then where
   svek reads it for a group (`GraphvizImageBuilder`, `Cluster`, `SvekResult.java:85,98`, `GroupMakerState`). Compare
   the jar's `svek-N.dot` for the repro (oracle-render leaves it; read it, then delete it) with ours.
3. Write the diagnosis artifact (mechanism, origin `file:line`, causal chain, ruled out) in the journal.
4. **If the origin is in this layer** (the model: which entities and links exist, their hidden flags, the projection):
   fix it, pin the fixture row to its new count, and check the survey. Comment on #274 with the evidence; it still
   closes with the umbrella.
5. **If the origin is in another layer** (svek driver #301, clusters #302, entity images #303): do not fix it here.
   Comment on #274 with the artifact, add `Blocked by #<that umbrella>.` and a line saying the model half is done, and
   leave `queue:held`. Journal it.

## Acceptance

- Given the T6 commit (or the journal row, if nothing changed in code), then the diagnosis artifact names the
  mechanism with upstream `file:line` and lists what was ruled out.
- Given #274 on GitHub, then it carries a comment with the measurement and the artifact, and names the layer that owns
  the fix.

Observability: N/A. Rollback: Reversible.
