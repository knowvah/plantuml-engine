# Decisions

**D1. One function ports `ActivityDiagram3#swimlane`, in a new `swimlane-dispatch.ts`.**

- _Context:_ both commands end in `diagram.swimlane(name, color, label)` (`ActivityDiagram3.java:88-97`, then
  `Swimlanes.java:159-167`). Ours has that body inside `trySwimlane` (`node-dispatch.ts:77-112`).
  `dispatch-support.ts`, where `RE_SWIMLANE` lives, is at 499 lines against a hook cap of 500.
- _Decision:_ move the lane code (`trySwimlane`, the displays map, `swimlaneDisplaysOf`, `RE_SWIMLANE`) to
  `src/diagrams/activity/swimlane-dispatch.ts`. Split it into two matchers, `trySwimlane` and `trySwimlane2`, and one
  executor that takes the name, the raw colour and the raw label. `trySwimlane2` follows `trySwimlane` in
  `LINE_HANDLERS`, as upstream registers it (`ActivityDiagramFactory3.java:108-109`).
- _Consequences:_ neither handler goes into `INSTRUCTION_HANDLERS`: the executor calls `enterSwimlane`.

**D2. Both patterns take their colour leaf from `COLOR_REGEXP`.**

- _Context:_ `exp6()` is `(?:(COLOR_REGEXP)\|)?` and `exp7()` is `(?:(COLOR_REGEXP))?` (`ColorParser.java:100-106`). Ours
  reads the pipe form's colour as `#[^|]+`, so `|#red|blue|L1|` is refused (the jar draws a gradient), while `|#a|L1|`,
  `|#light blue|L1|` and `|#line:red|L1|` draw (the jar: `Syntax Error?`).
- _Decision:_ take both colour leaves from `core/klimt/color/ColorParser.ts`'s `COLOR_REGEXP`. The pipe pattern becomes
  `^\|(?:(COLOR)\|)?([^|]+)\|([^|]+)?$`. The keyword form is matched in three linear steps, not by the literal
  pattern `^swimlane\s+(?:(COLOR))?\s*([^|]+?)(?:\s+as\s+([^|]+))?$` (flag `i`: `Pattern2.java:121` compiles every
  command case-insensitively).
- _Why not the literal:_ its adjacent `\s+`, `\s*`, `[^|]+?` and `\s+as` backtrack polynomially. A line of 10,000 spaces
  ending in `|` did not finish in 5 minutes. We ship in browsers, and CodeQL reports such patterns. The steps are in
  `lin`, [measurements/matcher-equivalence.mjs](measurements/matcher-equivalence.mjs): take the head, take the colour,
  split at the first ` as `. They gave the literal pattern's captures on all 299,593 strings of up to 6 tokens.
  _Amended 2026-12-13:_ `lin` is the planning prototype. The shipped `matchSwimlane2` gives back a colour's last
  character differently (journal row 8), and `tests/unit/activity/swk-swimlane-dispatch.test.ts` holds it to the
  literal pattern. The `\s` above is upstream's `[%s]`: ASCII blanks and U+00A0 (`Pattern2.java:56`, journal row 15).
- _Consequences:_ the pattern's backtracking is behaviour, and the steps keep it. `swimlane #FFF0` is colour `#FFF` and
  name `0` (`colour-only-valid`). `swimlane L1 #red` is a lane named `L1 #red`.

**D3. A lane line keeps its trailing `;`.** `parseNodes` strips one `;` from any line without a `:`
(`node-dispatch.ts`, the comment "Upstream has no ONE generic strip"), to emulate the bare keywords' `;?`. Neither lane
command has that leaf, so the jar's lane is named `L1;`, and `|L2|lab;` is titled `lab;`. Exempt lines that start with `|`
or with `swimlane` and a space, beside the `RE_ARROW_LABEL` exemption.

**D4. The name and the label pass through `Display.getWithNewlines`.** The label does in both commands
(`CommandSwimlane.java:100`, `CommandSwimlane2.java:107`), and the name does in `Swimlane`'s constructor
(`Swimlane.java:60`). Ours hands the raw text to a display block whose contract says the parser has already split it
(`activity-text-sheet.ts:155-159`), so `\n` is drawn as two characters. Use `displayWithNewlines`
(`dispatch-newline-sentinels.ts`).

- The lane keeps its raw name as its identity (`Swimlanes.java:169-172`).
- The name sets the display only when the lane is created. A label replaces it, and a later line without a label leaves
  it alone (`Swimlanes.java:164-165`).

**D5. An unknown colour draws neutral grey.** The 2026-11-04 ruling (#143), as #189 applied it, and
`DIVERGENCES.md` ("We draw where the jar errors") already name `CommandSwimlane2.java:105`. Use `colorOrNeutral`. This
adds no divergence. In `colour-only` (`swimlane #red`) the jar's regex reads colour `#re` and name `d`. It fails on the
colour, and its page then reports another diagram type's `Syntax Error?`. It is the same throw, so the same ruling.

**D6. Four separable findings are filed, not fixed.** Each was measured with the `|...|` form on the base, so none
comes from this command. Sources and oracles are in `measurements/separable/`.

| Id | Finding | Evidence |
|---|---|---|
| S1 | A `partition` or `switch` that is the whole diagram is drawn once more in the trailing special lane: frame and title, or the case boxes. We draw it in the real lanes only, so the canvas is also too narrow | `in-partition`, `partition-cross`, `in-switch`: 3 diffs each. `partition-after`, where the partition is not the root, is at 0. Start at `Swimlanes.java:116-123,329-343` and `UGraphicInterceptorOneSwimlane.java:68-109`: a shape that is no `Ftile` is drawn in every lane's pass |
| S2 | A document with lanes and no instruction: the jar draws a 36 px page (one lane) or the empty lanes with their titles (two). Ours is 0 by 0 | `alone` 4 diffs, `alone-two` 5. `start-only-two` is at 0 |
| S3 | A `switch` that starts in the second lane, after an action in the first: every shape differs | `switch-same` 87 diffs. _Amended 2026-12-13:_ S1's mechanism, so both are #357 (journal row 2) |
| S4 | `\l` or `\r` in a lane label sets the whole title's alignment in the jar. We keep the lines and lose the alignment | `label-align` 1 diff; `pipe-align` 41 on the base, 1 after D4. `Display.java:295-298` records it and `:649-650` (`create0`) lets it override the caller's; our displays are plain strings on the AST. `if (cc\rdddd?)` is at 46 diffs and may share the cause (`if-align`); an action is right today (`action-align`) |

**Line numbers:** the issue's citations for `CommandSwimlane2.java` and `ColorParser.java` are up to nine lines off the Java at
`~/git/knowvah/plantuml` today. The ones in this brief were checked there on 2026-12-13.

## Operational readiness

- **Observability:** N/A. No operation is added.
- **Rollback:** Reversible. Revert the squash commit.
- **Scale, on-call:** N/A, a pure parse path. The one risk is a slow pattern on a long line, which D2 removes for the
  keyword form. The pipe form's `COLOR_REGEXP` is quadratic: 140 ms on 10,000 characters, the same as every other user
  of that constant. _Amended 2026-12-13:_ no longer. The constant is written as two alternatives that take the same
  texts, so each of its users is linear in it (journal row 15).
- **Backwards compatibility:** no API, AST shape or option changes. Affected drawings move to the jar's. Three malformed
  `|#...|` forms that drew now draw the error page, as in the jar.

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #231 --branch feature/parity-queue` on 2026-12-13.

- **Plannable, not parked:** `queue:ready`, no `needs-ruling`, the jar's output defines done, and D5's ruling exists.
- **D1:** rejected adding the command to `node-dispatch.ts` with its pattern in `dispatch-support.ts`: that file has one
  line left. Rejected a second copy of the executor. Evidence: the prototype's file is 37 lines, and `node-dispatch.ts`
  drops from 464 to 418.
- **D2:** rejected fixing the keyword form alone and filing the pipe form. They are sibling leaves of one Java class, in
  the function being moved. Evidence: 4 rows reach the jar's answer, and no corpus render moves.
- **D2, matcher:** rejected the literal pattern, for the hang above. Rejected a line-length limit, which would refuse
  lines the jar draws.
- **D3:** rejected reading the raw line inside each handler, which leaves the strip in place for the stop-keyword check.
  Evidence: `pipe-semicolon` 17 to 0, `pipe-name-semicolon` 3 to 0, `name-semicolon` at 0.
- **D4:** rejected filing it. `getWithNewlines` is a line of the method being ported. Evidence: 46 and 49 diffs to 0.
- **D6:** rejected widening the mission to S1 to S4, which are layout or the AST's display type, not the command.
- **Gate location:** rejected adding the rows to `unresolved-colour`: 72 of the 76 have no unknown colour. Rejected
  capturing them as corpus rows, which trips the routing and refusal gates.
- **Blast radius, decomposition and stop conditions:** as the README and the batch overviews state them.
