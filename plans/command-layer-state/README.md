# command-layer-state (clst)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.
**Source:** GitHub issue #300 (umbrella, layer 2 of 8: the command layer). Planned unattended on 2026-12-18 at
`feature/parity-queue` `dd74d5e19`. This mission covers **step 1** (port the missing shared classes into core) and
**the state move**. Description, then class, are later missions this one files at exit (D1).

## Objective

Upstream, one `PSystemCommandFactory` searches a registered list of command classes, line by line, pass by pass. The
port has no core factory, and state answers with its own hand-written regex table and pending-block machine. Replace
both, so that:

- `src/core/command/` holds `PSystemCommandFactory`, `ProtectedCommand`, `CommonCommands` and every shared command
  class `StateDiagramFactory` registers, under upstream names.
- `src/diagrams/state/` holds `StateDiagramFactory.ts`, whose `initCommandsList` is upstream's list in upstream's order
  (`statediagram/StateDiagramFactory.java:82-119`), and `command/*.ts`, one file per `statediagram/command/*.java`.
- The regex table, the note and json pending machines and the helpers only they use are deleted.
- The state sources the jar accepts or refuses differently today come out as the jar has them (the probe table below).

Layout and render do not change, except to draw the `map` leaf the parser can now produce (T10, D6). Upstream root: `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/` (called `$J` in the task files).

## Starting state, measured 2026-12-18 on `dd74d5e19`

| What | Today |
|---|---|
| Core command layer | `SingleLineCommand2`, `CommandMultilines2`, `multiline-candidate.ts`, `CommandExecutionResult` (no `errorAt`), `CommandFootboxIgnored`, `CommandRankDir`, `note/CommandFactoryNoteOnLink` are ported classes. `CommandCreateJson.ts` is functions plus a `JsonCommandHost`; `Command.ts` is a pattern table, not upstream's interface. |
| Missing in core | `PSystemCommandFactory`, `ProtectedCommand`, `CommonCommands`, `CommandPragma`, `CommandNope`, `CommandMinwidth`, `CommandPage`, `CommandRotate`, `CommandNamespaceSeparator`, `CommandHideEmptyDescription`, `CommandHideShowByVisibility`, `CommandHideShowByGender`, `CommandHideShow2`, `CommandRemoveRestore`, `CommandUrl`, `CommandCreateMap`, the `CommandCreateJson` and `CommandCreateJsonSingleLine` classes, `CommandFactoryNote`, `CommandFactoryNoteOnEntity` |
| State parser | `parser.ts` 495 lines, `state-commands{,-declarations,-notes}.ts` 1,048, `state-json-commands.ts` 218, and 13 helper files. 65 (file, class) pairs cite a class of this layer without importing a port of it, in 21 files. |
| Other engines, same count | class 39, description 13 (their own steps); timing, wire, regex, ebnf, cheneer, activity-legacy and others keep dispatch-loop copies (out of scope, D1) |
| State survey | read `parity-state.json` at the base; the every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` |

**The probe table.** Jar (`scripts/oracle-render.sh`) against port, 2026-12-18. T1 turns each row into a fixture.

| Source (after `state A` unless shown) | Jar | Port |
|---|---|---|
| `A --> B :` (#291) | Syntax Error? at that line | draws |
| `}` or `end state` at root | No inner state defined | ignored |
| `url for A is [[http://x.com]]`, `url of A is …` | link on A | Syntax Error? |
| `state été`, `été : texte`, `note right of été : n`, `[*] --> été` | draws | Syntax Error? |
| `state "a" as A <<b>> [[http://x.com{tip} l]] #red;line:blue ##[bold]green : body` | draws | Syntax Error? |
| `A --> [h]` | history circle | a state named `h` |
| `map M {` … `}` (also in a composite, linked, with `c *-> A`, colours, stereotype) | `EntityImageMap` | Syntax Error? |
| map on an existing name / bad row / unknown link target | `Map already exists: A` / `Map definition should contains key => value` / `No such entity Z`, at the closer | Syntax Error? at the opener |
| `note left of A #badcol : hi`, its multi-line form, `note as N2 #badcol` | No such color, at the note's last line | draws |
| `note left of A $t1 <<foo>> #pink : hi` + `hide $t1` | draws | Syntax Error? |
| `A --> B`, `note on link`, `end note` | No note defined, at the closer | draws |
| `json J {` / `"a":` / `}` | Syntax Error? at the opener | draws an empty leaf |
| `minwidth 300`, `page 2x3`, `rotate` | accepted | Syntax Error? |
| `page 0x3` | Argument must be positive | Syntax Error? |
| `!pragma graphviz_dot jdot` | This directive has been renamed … | ignored |
| root `--` after a closed concurrent composite, then `state E` | draws | crash: `no state record for the group` |

Already the same: `hide footbox`, `state A begin`, `hide members`, note stereotypes and colours on a multi-line note,
`set namespaceSeparator none`, `A : x` field lines, `header : x` as a field, concurrent-state refusals.
Not this layer: `json J {"a":1}` beside `json K 12` is 235 wide against 236 (leaf sizing, #303).

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `command-layer-state/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- A change to a fork citation needs `npx tsx scripts/update-cuca-fork-pin.ts` in the same commit.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params.
- `npm run svg:survey` takes about 16 minutes. Run it alone, in the background, and wait on a marker in its log. At
  load above ~20 rerun with `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally, run producers **alone**, and never `cd` below the repo root.

- **AST snapshot:** `npx tsx plans/cuca-model-state/measurements/ast-snapshot.mts capture /tmp/clst-ast-base` (T1, once)
  and `… compare /tmp/clst-ast-base`. If the capture is gone: `git checkout <T1 sha> -- src`, capture, then
  `git checkout HEAD -- src`.
- **Jar against port, whole directory:** `npx jiti plans/command-layer-state/measurements/probe.mts <dir>`. The pairs
  are `<dir>/in/*.puml` with `<dir>/out/*.svg` (from `scripts/oracle-render.sh <dir>/out <dir>/in/*.puml`), or both
  flat in `<dir>`, as in `tests/fixtures/command-layer-state`. Exit 1 = at least one difference.
- **Error pages:** `npx jiti plans/error-trace-umlsource/measurements/listing-probe.mts /tmp/clst-listing.json`. The survey counts
  any error page against any error page as conformant, so this probe is the only check of line, listing and message.
- **Every engine:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D8. Amend `decisions.md` with the date, then halt.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core class that disagrees with upstream once state reaches it. Fix the core port, quote the line, check its other
  consumers with the survey, and journal it.
- A unit test that reaches into a retired helper. Rewrite it against the command, `StateDiagram` or `parseState`,
  asserting the same values, and journal each one. Never delete an assertion because its helper went.
- A snapshot difference that a probe-table row or an oracle explains. Journal the input, the command and the Java line.
- A residual with a separable mechanism: file it under the driver's filing rules (search open issues by upstream class
  first, comment instead of a twin; `queue:held` + `parity` + `Blocked by #<umbrella>.` when an open umbrella owns it,
  else `queue:ready` + `parity`), with the measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task when the hook or the snapshot needs it; one commit per green step.
- Author more probes for a branch you port, each with its oracle, and add them to the T1 fixture directory.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Keep an engine-facing signature of an existing core helper (`JsonCommandHost`, `matchAnnotationCommand`) when another
  engine still calls it.

## Blast radius

- **Data model:** none public. `StateKind` gains `'map'` (internal AST, D6).
- **API contracts:** `dist/*.d.ts` must stay byte-identical (T0 snapshot, exit check). Some state sources that drew now
  give an error page, and some error pages now draw; each is the jar's answer (the probe table).
- **Service dependencies:** none. Nothing new in `package.json`.
- **Other engines:** core gains files, and some existing core modules change what every engine using them does. The
  survey checks that no row is lost.
  - `RegexComposed`: a line with a long blank or dash run is refused early when its pattern cannot match the line cut
    short. Speed only, no match changes (journal rows 29 and 46).
  - `multiline-candidate.ts`: a block whose `{{` never ends claims nothing (ebnf, activity-legacy, timing; row 25).
  - `TextBlockMap.ts`: an empty map cell is one space (class and description maps; row 19).
  - `core/command/CommandCreateJson.ts`: in a json block, every name must open with a quote (class, description; row 46).
  - `EntityImageState.ts` exports `MIN_WIDTH` and `MIN_HEIGHT`. No behaviour change.

| File | Action | Task |
|---|---|---|
| `tests/fixtures/command-layer-state/*`, `tests/oracle/svg-conformance/command-layer-state.authored.test.ts` | Create | T1 |
| `src/core/command/{PSystemCommandFactory,ProtectedCommand}.ts`; `CommandExecutionResult.ts` | Create / Modify | T2 |
| `src/core/command/{CommonCommands,CommandPragma,CommandNope,CommandMinwidth,CommandPage,CommandRotate}.ts`, `src/core/classdiagram/command/{CommandNamespaceSeparator,CommandHideShowByVisibility,CommandHideShowByGender}.ts`, `src/core/statediagram/command/CommandHideEmptyDescription.ts` | Create | T3 |
| `src/core/classdiagram/command/{CommandRemoveRestore,CommandHideShow2,CommandUrl}.ts` | Create | T4 |
| `src/core/objectdiagram/command/{CommandCreateMap,CommandCreateJson,CommandCreateJsonSingleLine}.ts` | Create | T5 |
| `src/core/command/note/{CommandFactoryNote,CommandFactoryNoteOnEntity}.ts` | Create | T6 |
| `src/diagrams/state/state-records.ts`, `src/diagrams/state/command/{CommandCreateState,CommandAddField}.ts`, `src/core/classdiagram/command/CommandCreateClassMultilines.ts` (`addTags` only), `StateDiagram.ts` | Create / Modify | T7 |
| `src/diagrams/state/command/{CommandCreatePackageState,CommandCreatePackage2,CommandEndState,CommandConcurrentState}.ts` | Create | T8 |
| `src/diagrams/state/command/{CommandLinkState,CommandLinkStateCommon,CommandLinkStateReverse}.ts` | Create | T9 |
| `src/diagrams/state/{ast,state-sizing,state-leaf-content,state-geo-types,layout-ink-extent,renderer}.ts`, `renderer-map.ts` (new) | Modify / Create | T10 |
| `src/diagrams/state/StateDiagramFactory.ts`, `plans/command-layer-state/measurements/shadow-compare.mts` (retired in T12, with the old parser) | Create | T11 |
| `src/diagrams/state/parser.ts`, `index.ts`, `state-ast-from-diagram.ts`, the retired files (T12 list) | Modify / Delete | T12 |
| `tests/helpers/cuca-forks.ts`, `tests/architecture/{cuca-fork-pin.json,command-layer-state.test.ts}` | Modify / Create | T13 |
| `tests/unit/state/*.test.ts` that reach retired helpers | Modify | T12 |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json` | Modify | every task / batch close |

## Batches
| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: acceptance rows, the factory, common commands](batch-1/overview.md) | T1-T3 | [x] |
| [2: shared entity, map, json and note commands](batch-2/overview.md) | T4-T6 | [x] |
| [3: state commands, map leaf](batch-3/overview.md) | T7-T10 | [x] |
| [4: switch, retire, pin](batch-4/overview.md) | T11-T13 | [x] |
| [exit](batch-exit/overview.md) | T14 | [x] |
| [squash](batch-squash/overview.md) | T15 | [x] |

## Done when (step 1 and the state step of #300)

- [x] Every class `StateDiagramFactory.java` and `CommonCommands.addCommonCommands1` register has a core port or a
      `src/diagrams/state/command/` port with `@see file:line`, or is named in D3's list of matcher-backed entries.
- [x] `StateDiagramFactory.ts#initCommandsList` is upstream's list in upstream's order, pinned by a test.
- [x] The T12 retirement list is gone, and no `src/diagrams/state` file is a fork of this layer (T13's test).
- [x] Every probe-table row passes in the T1 gate; #291's done-when holds.
- [x] The snapshot shows 0 unexplained differences against T1's capture, and the listing probe no new non-`same` row.
- [x] 0 conformant losses in every engine; the DOT-parity gates stay EQUAL; `dist/*.d.ts` unchanged.
- [x] The description and class step issues are filed, and #300 carries the status comment (T14).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

The rest of #300's done-when (description and class on the core commands; members #284, #285, #295, #257, #205, #215,
#296, #286, #251) belongs to the next two steps (D1).

## Mission summary (2026-12-18)

All 16 tasks are done; none is blocked. State parses through core `PSystemCommandFactory`, and its old parser is gone.

| Measure | Result |
|---|---|
| Survey, every engine | 0 rows lost, 1 gained (`xabipu-35-kece197`) |
| Snapshot, 797 state inputs | 146 differ, 0 unexplained (96 are this mission's fixtures) |
| Error pages (listing probe) | no row worse, 1 now the jar's |
| Authored fixtures | 112, all matching the jar |
| Fork pin | state 0, description 21, class 53 for this layer |
| `dist/*.d.ts` | unchanged |

**Decisions to review**
- D2: the first-token index is not ported. Parsing takes 1.72x to 1.89x the old parser's time (bar: 2x).
- `RegexComposed` refuses a line with a long blank or dash run early (journal rows 29, 46). Port-only; it never changes
  a match.
- Shared core behaviour changed for other engines too: unterminated `{{` blocks, empty map cells and json names (Blast
  radius, "Other engines").
- The signed acceptance of `svg-unknown/xabipu-35-kece197` is dropped, because the port now refuses it as the jar does.
- `!pragma svgsize` stays unported (#388): the oracle cannot show it.

**Issues.** Filed: #385 (description step), #386 (class step), #387 (the other engines' dispatch loops), #388 (`svgsize`).
Fixed here, and still open until the branch merges: #291, #274. Commented: #300, #381, #329 and the ten members.

**Commits before the squash** (tag `command-layer-state/pre-squash`)

| Commit | Subject |
|---|---|
| `9413171fa` | docs(clst): add the command-layer-state brief |
| `a4ffb682c` | test(state): author the command-layer acceptance rows |
| `33de092a3` | feat(command): port PSystemCommandFactory and ProtectedCommand into core |
| `56a66c913` | feat(command): port CommonCommands and the classes it registers |
| `9fc48ebbe` | docs(clst): close batch 1 |
| `371ff62be` | feat(command): port remove/restore, hide/show and url for entities |
| `1d35bcc9e` | feat(command): port the map and json leaf commands as classes |
| `d516b41b8` | feat(command): port the note factories for entities and free notes |
| `3472f4782` | docs(clst): close batch 2 |
| `f50d5c316` | feat(state): port the state and field commands with their records |
| `e9ebd4196` | fix(state): draw concurrent regions of root and empty regions |
| `42f03aee5` | feat(state): port the link commands |
| `9bca04231` | feat(state): draw the map leaf |
| `5839bfa4f` | feat(state): add the state diagram factory |
| `7fb3273c1` | refactor(state): parse through the state diagram factory |
| `8cdfcea11` | test(state): keep state on the core command layer |
| `02669c09a` | fix(state): leave a hidden composite out of the canvas |
| `1343632ad` | test(state): promote the hidden composite row of #274 |
| `41bf8cf77` | docs(state): close the command layer switch |

## Documents
- [decisions.md](decisions.md): D1 to D8, operational readiness, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** `.claude/settings.autonomous.json` covers every command here. It is deliberately not regenerated: the
SessionStart hook compares it with the live `.claude/settings.json`.
