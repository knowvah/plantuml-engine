# T3: `CommandSwimlane2`

Decisions: D1, D2 (keyword form), D3, D5. Needs T2's executor.

## Mechanism

No entry in `LINE_HANDLERS` matches `swimlane ...`, so `dispatchLine` refuses it and we draw the error page. Upstream
registers the command right after the pipe form (`ActivityDiagramFactory3.java:108-109`).

## Task

1. Open `CommandSwimlane2.java:65-109` and `SingleLineCommand2.java` (`isValid`: the line is trimmed) first.
2. **Red:** extend the T2 unit test:
   - `swimlane L1`; `SWIMLANE L1`; `swimlane #pink L1 as First`; `swimlane L1 AS First`;
   - `swimlane L1 #red` is a lane named `L1 #red` with no colour, and `swimlane L1 as` one named `L1 as`;
   - `swimlane #FFF0` is colour `#FFF` and name `0`; `swimlane #red-b` is colour `#red` and name `-b`;
   - `swimlane`, `swimlaneL1` and `swimlane L1|x` are refused;
   - `start` then `swimlane L1` is refused with `SWIMLANE_AT_START_MESSAGE`;
   - the matcher gives the literal pattern's captures on every string of up to 4 tokens, as
     `measurements/matcher-equivalence.mjs` does on 6. The literal pattern lives in the test only;
   - a line of 10,000 spaces ending in `|`, and one of 2,500 ` as `, each match or refuse at once.
3. **Green:** add `trySwimlane2` with D2's three steps and `@see` `CommandSwimlane2.java:65-80,102-109`. Register it after
   `trySwimlane`. Extend the `;` exemption to it.
4. Move the rows: 54 to `ZERO`; `colour-only`, `colour-pipe-name`, `one-unknown` and `two-unknown` to `NEUTRAL`. The
   grey shows only with two lanes (`Swimlanes.java:276`), so `one-unknown` asserts that we draw, as `act-swimlane` does in
   `unresolved-colour.authored.test.ts` (`unseen`). The 5 of D6 stay `OPEN`, at 4 (`alone`), 5 (`alone-two`), 3
   (`in-partition`), 3 (`in-switch`) and 1 (`label-align`), and now name the issues T1 filed.
5. In `DIVERGENCES.md`, "We draw where the jar errors", replace "`CommandSwimlane2.java:105` once that command is ported,
   #231" with the plain citation.
6. `npm run catalog`. The measurer must print `rows 76 zero 60 jarError 10 neutral 3 invalid 0 oursError 7`.
   `render-hash.mts` against the base: `corpus/activity/zezaju-29-duni146` and the new fixtures only. `zezaju-29` must
   still draw our error page. At planning it read `(line 6)`, where the jar says line 7: our page numbers every refusal
   one lower than the jar's file line today (four other sources checked). That is not this mission's.
7. Commit: `feat(activity): port the swimlane keyword`, footer `Refs: #231`.

## Read-set

- `plans/swimlane-keyword/measurements/matcher-equivalence.mjs`
- `src/diagrams/activity/swimlane-dispatch.ts` (T2)
- `src/diagrams/activity/node-dispatch.ts`, `LINE_HANDLERS` and `INSTRUCTION_HANDLERS`
- `src/core/klimt/color/ColorParser.ts:20`
- `tests/oracle/svg-conformance/unresolved-colour.authored.test.ts:145-160`

## Acceptance

- Given the five rows of #231, when rendered, then four are at 0 diffs (`one`, `one-trailing-colour`,
  `one-trailing-unknown`, `two`) and `one-unknown` draws.
- Given `swimlane #zzblue L1` and a second lane, then the first lane is `#D3D3D3`.
- Given both spellings in one document, when they name the same lane, then they reach the same lane (`mixed*`).
- Given a `swimlane` line inside `if`, `while`, `repeat` or `fork`, then 0 diffs (`in-*`).
- Given a 10,000-character line, then matching takes milliseconds.

Observability: N/A, no new observable operations. Rollback: Reversible.
