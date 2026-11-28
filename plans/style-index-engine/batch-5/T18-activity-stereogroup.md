# T18: activity reads `Stereogroup` as upstream does

**Java:** the activity commands that build a `Stereogroup` (`grep -rln Stereogroup ~/git/knowvah/plantuml/src/main/
java/net/sourceforge/plantuml/activitydiagram3`: `CommandActivity3`, `CommandActivityLong3`, `CommandActivityList`,
`CommandBackward3`, `CommandBackwardLong3`, `CommandIf2`/`If4`, `CommandElseIf2`/`3`, `CommandEndif3`, `CommandWhile3`,
`CommandRepeat3`, `CommandRepeatWhile3`(`Multilines`), `CommandFork3`, `CommandSwitch`, `CommandEndSwitch`,
`CommandStart3`, `CommandStop3`, `CommandEnd3`) and `ActivityDiagram3`, `InstructionRepeat`, `FtileFactory`,
`FtileFactoryDelegator`, `VCompactFactory`, `FtileFactoryDelegatorRepeat`.

**Writes:** `src/diagrams/activity/dispatch-stereogroup.ts` and the activity files that read it (`grep -rl
"stereogroup\|Stereogroup" src/diagrams/activity`), `tests/fixtures/stereogroup/*` (upstream's
`vega/nonreg/stereogroup/inline-semicolon-property-list.puml` + probes, jar oracles),
`tests/oracle/svg-conformance/stereogroup.authored.test.ts`, `tests/unit/core/style/style-specificity-fixtures.test.ts`
(drop the `it.fails`).

Steps:
1. Gate first: the upstream fixture plus one probe per property in the inner list (`BackGroundColor`, `FontColor`,
   `LineColor`, `FontStyle`, `FontSize`, `LineThickness`), `<<#pink>>`/`<<##blue>>`/`<<###red>>` labels, two groups,
   and the same lists on an `if`, a `repeat`, a `backward` and a `fork` (each from the command list above). Oracles
   from `scripts/oracle-render.sh`.
2. Replace `dispatch-stereogroup.ts`'s partial reader (`stereogroupBackColor`, `BACK_COLOR_LABEL`) with the core
   `Stereogroup`: each command builds it where upstream does, and the colours/style reach the ftile where upstream
   applies them (quote the line per command). Retire the local copy.
3. Pin every row; drop the `it.fails` for `inline-semicolon-property-list`.

## Acceptance
- Given `:foo1; <<FontColor:red;BackGroundColor:blue;>>`, then `foo1` is filled `#00F`, stroked `#000`, text red, as
  the jar (#221, #245).
- Given every gate row, then `ZERO`, or `OPEN` with a mechanism and a filed issue.
- Given the full survey, then 0 lost.

Observability: N/A. Rollback: Reversible.
