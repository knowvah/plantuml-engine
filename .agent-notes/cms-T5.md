## Observation: a state-only survey does not cover the authored state fixtures
- **Context**: cms T5 moved `hide`/`remove` onto core `HideOrShow`. A state-only `svg:survey` (corpus rows) came back
  byte-identical, but the batch-close `npm test` lost two zero rows in `state-node-label.authored.test.ts`.
- **Finding**: `npx jiti scripts/svg-parity-survey.ts state` reads `test-results/dot-cache/state` only. The authored
  fixtures (`tests/fixtures/state-node-label`, `hidden-note-host`, ...) are gated by their own
  `tests/oracle/svg-conformance/*.authored.test.ts`, and the AST snapshot cannot see layout-time results.
- **Impact**: after any change to layout-time state behaviour, run `npx vitest run tests/oracle/svg-conformance` (the
  authored gates) before committing, not just the snapshot and the corpus survey.
- **Confidence**: High

## Observation: core HideOrShow matches the entity's own stereotype, not a port record
- **Context**: same task; `hide <<transition>>` stopped hiding node-style label leaves.
- **Finding**: `HideOrShow#isApplyableStereotype` reads `Entity#getStereotype()`. Any port path that keeps a stereotype
  only on its own AST record (here `State.stereotype` on the label leaf) is invisible to core hide/remove. Upstream sets
  it at `CommandLinkStateCommon.java:339`.
- **Impact**: when an engine moves a fold onto a core method, every attribute the method reads must be set on the
  entity at creation, with the upstream line that sets it.
- **Confidence**: High
