## Observation: the corpus and every gate missed a new error page
- **Context**: T18, reading each `unported` message that class can now reach.
- **Finding**: `<style> note { ShowStereotype false }` with a `note on link` threw in core `EntityImageNoteLink`. The
  base drew it at 0 diffs. No corpus row, authored row or unit test has that pair, so the survey reported 0 lost.
- **Impact**: when an engine moves onto a core class, grep that class for `UnportedError` and `throw`, then cross real
  sources with skin param, style and pragma preambles and compare with the base (decision journal row 31).
- **Confidence**: High

## Observation: doc comments of `theme*.ts` and `dispatcher-types.ts` are published
- **Context**: sweeping comments that name retired files.
- **Finding**: they are copied into `dist/*.d.ts`. Eight still name files of this mission's retired layer.
- **Impact**: a comment edit there changes the published types; do it with a release that may move them. `Theme`'s
  cardinality font fields have no reader in core for the same reason.
- **Confidence**: High

## Observation: dead exports in the state engine
- **Context**: comparing exports with the base; not touched, as they were dead before this mission.
- **Finding**: `wrapLink` and `WrapLinkInfo` (`src/diagrams/state/renderer-group.ts`), `toRect` and `fromRect`
  (`src/diagrams/state/state-composite-frontier.ts`). Only a unit test reads the last two.
- **Impact**: a cleanup can delete them.
- **Confidence**: High

## Observation: a class note ignores the font colour of its stereotype
- **Context**: `.foo { FontColor blue }` and `note right of A <<foo>> : hello`.
- **Finding**: the jar writes the text in `#00F`, ours in `#000`; the back colour is right. Same on the mission base.
- **Impact**: recorded on #304, which draws class notes through core `EntityImageNote`.
- **Confidence**: High
