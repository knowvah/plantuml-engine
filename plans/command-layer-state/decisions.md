# Decisions (clst)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #300 --branch feature/parity-queue` on 2026-12-18. Nobody confirmed these;
each records the rejected options and the evidence so the user can audit it. `$J` is
`~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/`.

### D1: This mission is step 1 of the umbrella plus the state move

**Decision.** Port into core the command classes state registers (step 1), then move state onto them. At exit, file one
step issue for description (#284, #215, #286, #251), then one for class (#285, #295, #257, #205, #296, #331), in that
order (T14). The other engines' dispatch-loop copies (timing, wire, regex, ebnf, cheneer, activity-legacy, nwdiag,
board, …) are outside the umbrella's three engines; T14 files one issue for them.

**Rejected.**
- *The whole umbrella in one mission.* #300's "How" (user ruling 2026-11-26) moves engines one at a time, state, then
  description, then class, "each step its own mission with a full survey".
- *Step 1 alone.* Core classes with no consumer prove nothing; `cuca-model-state` did both for #299.
- *Porting class-only and description-only commands now* (`CommandLinkClass`, `CommandPackageWithUSymbol`, …). Their
  consumers are the later steps.

**Evidence.** `$J/statediagram/StateDiagramFactory.java:82-119`; #299's precedent, `plans/cuca-model-state/README.md`.

**Trap.** The driver relabels #300 `queue:on-branch` when this lands, and its members stay `queue:held`. T14 files the
step issues so they are not forgotten.

### D2: One core `PSystemCommandFactory`, over line indexes, with claim and execution apart

**Decision.** `src/core/command/PSystemCommandFactory.ts` ports `createSystem`, `executeFewLines`, `getCandidate` and
`finalizeDiagram`. It reads `UmlSource.lines` by index, as the port's `multiline-candidate.ts` already does, instead of
`IteratorCounter2`. Each registered command is a `FactoryCommand` whose `claim` consumes lines without touching the
diagram and whose `execute` runs inside `ProtectedCommand`. The split is needed because upstream consumes a claimed
command's lines on every pass and executes it only when `isEligibleFor(pass)` (`PSystemCommandFactory.java:214`).

It also carries the two port-only hooks: `executeDeclarationsBefore` (the preprocessor pulls `skinparam` and `<style>`
out of the source) on the first pass only, and refusals through `refuse`/`refusedAt`/`finalRefusedAt`.

`mandatoryFirstTokens` and the first-token buckets are **not** ported. Upstream's comment says an index "may skip
candidates but never reorder them" (`:77-84`), so it changes speed, not output. T11 measures parse time; over 2x the
old parser's, port the index then.

**Rejected.** *An `IteratorCounter2` port:* every core multi-line helper already takes `lineAt(i)`. *Hoisting
`TimingDiagramFactory.ts`'s loop as is:* it has one pass, and its claim and execution are one call.

### D3: Classes live at their upstream package; `CommonCommands` wraps the matchers core already has

**Decision.** Shared commands go to `src/core/` under the upstream package path (`command/`, `command/note/`,
`classdiagram/command/`, `objectdiagram/command/`, `statediagram/command/CommandHideEmptyDescription`, which
`CommonCommands` registers for every engine). State's own commands go to `src/diagrams/state/command/`, named after the
Java class.

`CommonCommands.addCommonCommands1` registers upstream's entries in upstream's order. Where core already ports the
behaviour as a matcher, the entry wraps it and keeps the Java class name: the title commands
(`annotations#matchAnnotationCommand`), the sprite commands (`matchSpriteCommand`), the scale commands
(`matchScaleCommand`), `CommandAssumeTransparent` (`isAssumeTransparent`), and `CommandSkinParam*`, `CommandSkin`,
`CommandStyle*` (accept and ignore a line that a hand-built source still holds). The rest are ported as classes (T3).

**Rejected.** *A class port of all ~40 common commands:* it would rewrite code every engine uses and is conformant, with
no state row to show for it. *A ninth engine copy of `common-commands-1.ts`:* that is the pattern the umbrella retires.

### D4: Commands are faithful; the raw tokens layout reads go through one record seam

**Decision.** Each state command is the Java body, line for line, on `StateDiagram`. `StateDiagramAST` still needs the
written tokens the entity does not give back (raw display, `#color`, `##line`, `<<stereogroup>>`, `[[url]]`, note text).
`src/diagrams/state/state-records.ts` holds them: `StateRecords { stateOf, transitionOf, noteOf }`, reached as
`diagram.records`, moved out of `ParseState`. A command writes its record as its last step, marked
`port-only, retires with the projection (#303/#304)`. `state-ast-from-diagram.ts` reads it. Shared core commands know
nothing of it: a hook parameter (`onNote`, `onLeaf`) that state's factory passes does the recording.

**Rejected.** *Recording inside core commands:* core would carry state's AST. *Dropping the projection now:* layout onto
entities is #303/#304.

### D5: Build beside, compare in the shadow, then switch

**Decision.** T2 to T10 add code nothing reaches. T11 builds `StateDiagramFactory.ts` and a script that parses every
snapshot input both ways and lists the differences. T12 switches `parseState` and deletes the old parser, after the
shadow list holds only differences a probe row or an oracle explains.

**Rejected.** *Moving one rule at a time inside the old loop:* the pending-note and pending-json machines own the loop,
and the registration order differs from upstream's, so mixed states would be neither parser.

### D6: The `map` leaf is drawn here

**Decision.** `CommandCreateMap` is the 20th registered command, and the jar draws it in a state diagram
(`map.puml`, 72x190). T10 gives `StateKind` a `'map'` and draws it with core `svek/image/EntityImageMap.ts`, the way
`'transitionLabel'` uses `EntityImageTransitionLabel`. `src/diagrams/description/description-entity-image.ts:124`
(`mapImageFor`) shows the parameters.

**Rejected.** *Leaving it to #303:* the parser would accept `map` and draw nothing right, or refuse what the jar accepts.
A row-port link (`key *-> dest`) that needs a svek change larger than T10 is the one part that may move to #303; journal
the measurement.

### D7: The json and map commands become classes; the other engines keep their entry points

**Decision.** `src/core/objectdiagram/command/CommandCreateJson.ts` and `…SingleLine.ts` are the class ports. They reuse
`parseJsonNode`, `isJsonBodyComplete` and the regexes in `src/core/command/CommandCreateJson.ts`, whose
`JsonCommandHost` API stays until class and description move. Description's `command-map.ts` and class's map command
stay too.

### D8: `ProtectedCommand` is ported here, and #381 keeps the engines

**Decision.** T2 ports `ProtectedCommand` (`$J/command/ProtectedCommand.java:54-77`) into core and state uses it. #381
says "if that lands first, take them from there". T14 comments on #381 that the core class exists; the seven copies and
the other engines stay with #381.

## Operational readiness

- **Observability:** N/A, a pure library. The measurable indicators are the README's gates, survey and probes.
- **Rollback:** every task is Reversible (revert the commit). Nothing is persisted or published.
- **Scalability:** commands per line rise from 17 rules to about 60, on 3 passes. Bar: parsing the snapshot inputs takes
  at most 2x the old parser's time (T11).
- **On-call:** N/A. Likely failure modes: a command claims a line an earlier one claimed before (snapshot and shadow
  compare), a refusal on the wrong line (listing probe), a source that moves to another engine (survey).
- **Backwards compatibility:** no API change. Sources whose result changes are listed in the probe table and journaled.

## Documentation against code (code followed)

- #300 says core has no command class; `CommandFootboxIgnored`, `CommandRankDir` and `note/CommandFactoryNoteOnLink` are
  already ported.
- #300 counts "state 30" hand regexes; the (file, class) copy count on 2026-12-18 is 65 in 21 files.
- `state-ast-from-diagram.ts`'s header names `ParseState.transitionsOf`; the field is `transitionOf`.

## Pre-flight

| Check | Result |
|---|---|
| Branch and tree | `feature/parity-queue` at `dd74d5e19`, clean |
| `npm test -- --maxWorkers=4` | exit 0: 2,590 files passed, 1 skipped; 58,640 tests passed (2026-12-18) |
| `npm run lint` | exit 0 |
| `npm run typecheck`, `npm run build`, `npm run format:check` | not run at planning; T0's batch close runs them |
| `npm run svg:survey` | not run at planning; the committed `parity-*.json` are the baseline |
| Write-set paths | every Modify path exists; every Create path is new |
| Task specs | each has acceptance, observability and rollback lines; no Irreversible change |
| Diagrams | both render in the oracle jar |
