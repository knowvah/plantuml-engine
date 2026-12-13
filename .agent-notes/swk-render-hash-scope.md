## Observation: `render-hash.mts` reads few of the authored fixtures
- **Context**: swk (#231), proving which activity renders a parser change moves with
  `plans/else-when-colour/measurements/render-hash.mts`.
- **Finding**: it hashes every `.puml` under `tests/corpus/activity/`, and elsewhere only a file that holds an `endif`.
  Of the 76 new `activity-swimlane-keyword` fixtures it listed 2. An authored activity fixture without an `if` is not
  in its output, so "no changed row" does not cover it.
- **Impact**: for a change that is not about `if`, also grep `tests/fixtures` and the other corpus folders for the
  syntax, and run `npm test`, whose authored gates hold those rows.
- **Confidence**: High

## Observation: a command regex ported literally can hang on one long line
- **Context**: swk T3, `CommandSwimlane2.java:65-80`.
- **Finding**: `RegexConcat` puts `\s+`, an optional leaf, `\s*`, a lazy `[^|]+?` and `\s+as` side by side. As one
  JavaScript `RegExp` that backtracks polynomially: 10,000 spaces before a `|` did not finish in 5 minutes.
- **Impact**: before porting a command pattern literally, time it on 10,000 spaces plus a character it refuses. When it
  is slow, match it in steps, and hold the steps to the literal pattern over a small alphabet in the unit test
  (`tests/unit/activity/swk-swimlane-dispatch.test.ts`).
- **Confidence**: High

## Observation: an activity refusal loses the error page to the sequence engine on a tie
- **Context**: swk review, comparing our error page's message with the jar's on `start` then `swimlane L1`.
- **Finding**: the activity parser refuses with the jar's message, but its `consumed` is the body index, one lower than
  the jar's line (`enterSwimlane`, `swimlane-strategy.ts`). With one instruction before the lane it ties with the
  sequence engine's refusal of that instruction, and `mergeRefusals` keeps the first. Our page then says
  `Syntax Error? (Assumed diagram type: sequence)`. With three instructions before the lane, activity wins.
  `laep-T3c.md` fixed the same offset in the sequence parser.
- **Impact**: an authored error row that compares our message must expect this. A fix moves every activity error page.
- **Confidence**: High

## Observation: `parseNodes` trims more than the jar does
- **Context**: swk review, porting `[%s]` (`Pattern2.java:56`) as ASCII blanks and U+00A0 in `swimlane-dispatch.ts`.
- **Finding**: `parseNodes` trims each line with JavaScript's `trim()`, which also strips U+2003, U+3000 and U+FEFF. The
  jar's `StringUtils.trin` strips `c <= ' '` and U+00A0 only (`StringUtils.java:655-657`; ported in
  `core/string-utils-trim.ts`). A lane line that starts or ends with one of those differs for that reason alone.
- **Impact**: it concerns every activity command, not the lane commands.
- **Confidence**: High

## Observation: upstream's colour pattern is quadratic, and has copies
- **Context**: swk review, `|#` and 100,000 letters took 5 s.
- **Finding**: `#\w+[-\\|/]?\w+` can split a run of word characters anywhere. `ColorParser.ts#COLOR_REGEXP` is now
  `#(?:\w+[-\\|/]\w+|\w{2,})`, with the same captures. `PART2` in the same file, and the copy in `class-note-on-link.ts`,
  still have the upstream form.
- **Impact**: use `COLOR_REGEXP`, not a new copy of the Java text.
- **Confidence**: High
