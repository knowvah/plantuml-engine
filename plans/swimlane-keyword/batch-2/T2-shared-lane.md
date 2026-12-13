# T2: one lane executor, and the pipe form

Decisions: D1, D2 (pipe form), D3, D4.

## Mechanism

`CommandSwimlane#executeArg` (`CommandSwimlane.java:95-102`) and `CommandSwimlane2#executeArg`
(`CommandSwimlane2.java:102-109`) are the same four lines. They differ in their pattern only. Ours has the executor
inside the pipe form's handler, and the pipe form departs from it in three places: the colour leaf (D2), the stripped `;`
(D3) and the unsplit `\n` (D4).

## Task

1. Open `CommandSwimlane.java:64-102`, `ActivityDiagram3.java:88-97`, `Swimlanes.java:159-177`, `Swimlane.java:58-80` and
   `ColorParser.java:100-106` first.
2. **Red:** `tests/unit/activity/swk-swimlane-dispatch.test.ts`, through `parseActivity`:
   - `|#red|blue|L1|` gives lane `L1` with colour `#red|blue`; `|#a|L1|` is refused;
   - `|L1|lab;` gives display `lab;`, and `|L1|;` gives display `;`;
   - `|A\nB|` keeps the name `A\nB` (four characters) and displays two lines. A later `|A\nB|` reaches the same lane;
   - `|L1|First`, then `|L1|`, keeps `First`; then `|L1|Third` gives `Third`;
   - a bare keyword still loses its `;` (`start;`).
3. **Green:** create `src/diagrams/activity/swimlane-dispatch.ts` (D1). Move `trySwimlane`, the displays map,
   `swimlaneDisplaysOf` and `RE_SWIMLANE` there, with `@see` to each Java method. Change the pattern, the `;` exemption in
   `parseNodes`, and the display. Rewrite `RE_SWIMLANE`'s stale comment.
4. Move the 7 pipe rows: `pipe-gradient-pipe`, `pipe-semicolon`, `pipe-name-semicolon` and `pipe-newline` to `ZERO`;
   `pipe-colour-short`, `pipe-colour-words` and `pipe-colour-part2` to `ERROR`.
5. `npm run catalog`. The measurer must print `rows 76 zero 6 jarError 10 neutral 0 invalid 0 oursError 70`.
   `render-hash.mts` against the base: the new fixtures only.
6. Commit: `fix(activity): read a pipe swimlane line as upstream does`, footer `Refs: #231`.

## Interface output (T3)

One function takes the context, the line index, the raw name, the raw colour or `undefined`, and the raw label or
`undefined`. It returns `DispatchResult | ParseRefusal`. Keep it at 5 parameters or fewer: pass the captures as one
object.

## Read-set

- `src/diagrams/activity/node-dispatch.ts:73-117`, and `parseNodes`' `;` comment
- `src/diagrams/activity/dispatch-support.ts:26-42`
- `src/diagrams/activity/dispatch-newline-sentinels.ts`
- `src/diagrams/activity/swimlane-strategy.ts` (not changed)

## Acceptance

- Given the 9 `pipe-*` rows, when rendered, then 6 are at 0 diffs and 3 draw our error page.
- Given the corpus, when hashed, then no corpus row differs from the base.
- Given `tests/unit/activity/swimlane-name-untrimmed.test.ts` and the two `auc`/`aepp` lane tests, then they pass unchanged.

Observability: N/A, no new observable operations. Rollback: Reversible.
