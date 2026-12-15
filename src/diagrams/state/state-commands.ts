/**
 * Command-dispatch table for the state parser: an array of
 * `{ pattern, passes, execute }` entries tested against each trimmed line in
 * priority order. First match wins; `passes` then gates whether `execute`
 * actually runs — mirrors upstream's `Command#isEligibleFor(ParserPass)`
 * check, which happens AFTER a command's pattern already claimed the line
 * (a non-eligible match still "owns" the line — it just no-ops — rather
 * than falling through to a later, less-specific rule).
 *
 * Order mirrors `StateDiagramFactory#initCommandsList` where it matters
 * (structural symbols before declarations before notes before the generic
 * `CODE : text` body-line command) — see each rule's comment for its
 * upstream citation. See `state-parse-state.ts`'s `Pass` doc for the
 * two-pass architecture (mission A4/Phase L, ParserPass ONE/TWO/THREE port).
 * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java
 */

import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import { RE_ASSUME_TRANSPARENT } from '../../core/assume-transparent.js';
import type { Transition } from './ast.js';
import { matchScaleCommand } from '../../core/scale-command.js';
import { type ParseState, type Pass, addDescriptionLine, currentOwner } from './state-parse-state.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import { emitTransition } from './state-link-add.js';
import { createTransitionWithIntermediateNode, endpointName, shouldUseNodeStyle } from './state-node-style.js';
import { endpointEntity, resolveDescriptionTarget } from './state-parse-resolve.js';
import { parseLabel } from './state-parse-helpers.js';
import { parseTransitionLine } from './state-transitions.js';
import { NOTE_COMMANDS } from './state-commands-notes.js';
import { JSON_COMMANDS } from './state-json-commands.js';
import { DECLARATION_COMMANDS } from './state-commands-declarations.js';
import { rankdirOf } from './state-ast-walk.js';

/**
 * Shares field NAMES (`pattern`/`execute`/`passes`) with the generic
 * `core/command/Command.ts`, but is deliberately NOT an alias of
 * `CoreCommand<ParseState>`: `execute` here keeps the 3rd `pass` argument
 * upstream's real `execute(D, BlocLines, ParserPass)` takes
 * (`Command.java:44`) because several state commands (the concurrent-region
 * separator, the multi-line note closers) branch on it; `passes` is
 * required (every state command needs an explicit eligibility list) and
 * typed `Pass[]` (`'one' | 'two' | 'three'`, `state-parse-state.ts`), not the
 * core `ParserPass`, since state's own pass architecture predates and
 * is coarser than the shared 3-value model. Verified empirically: aliasing
 * to `CoreCommand<ParseState>` breaks ~40 call sites across this file,
 * `state-commands-declarations.ts`, `state-commands-notes.ts`, and
 * `state-json-commands.ts` (extra required `execute` param, `Pass` vs
 * `ParserPass` literal mismatch) — all outside this task's write-set, so
 * left as a documented divergence rather than forced.
 * @see ../../core/command/Command.ts
 */
export interface Command {
  pattern: RegExp;
  /**
   * Which pass(es) `execute`'s side effects actually apply on. The pattern
   * is tested (and can match) on EVERY pass regardless of this list —
   * eligibility is checked only after a match is found (`parser.ts`'s
   * `dispatchCommand`), matching upstream's `isEligibleFor` semantics.
   *
   * The two multi-line note openers (attached/freestanding) are the one
   * deliberate exception: they list BOTH passes so the block is always
   * opened/swallowed regardless of pass — their real single-pass side
   * effect (pushing into `ast.notes`) is instead gated at the CLOSER, in
   * `parser.ts`'s `handlePendingNoteLine`/`noteFinalizePass`. Doing it
   * there (not here) is what stops a bracket-closed attached note's `}`
   * from being misread as a composite-close (rule 5, ALL-pass-eligible) on
   * whichever pass the note "isn't really" eligible for.
   */
  passes: readonly Pass[];
  execute(ps: ParseState, match: RegExpExecArray, pass: Pass): void;
  /**
   * Optional pass-INDEPENDENT confirmation for a `pattern` that is a cheap
   * over-matching pre-filter rather than upstream's real anchored grammar
   * (rule 16's `/[<>]/` is the one case today). When present, a `pattern`
   * match is only treated as "this line is claimed" (`parser.ts`'s
   * `dispatchCommand`) if `confirm` also returns `true` — mirroring
   * upstream's `getCandidate` (`PSystemCommandFactory.java:169-175`), which
   * tests each command's FULL anchored regex, independent of pass, before
   * `isEligibleFor` is ever consulted. A `false` confirm makes the loop
   * keep searching later commands, exactly like a real non-match would.
   * Commands whose `pattern` already IS the real anchored grammar (every
   * other rule in this file) omit `confirm` — `undefined` always confirms.
   */
  confirm?(match: RegExpExecArray): boolean;
}

// ---------------------------------------------------------------------------
// Order matters: patterns are tested top-to-bottom; first match wins.
// ---------------------------------------------------------------------------

/** This port's pass names to upstream's `ParserPass`. */
const PASS_OF: Readonly<Record<Pass, ParserPass>> = {
  one: ParserPass.ONE,
  two: ParserPass.TWO,
  three: ParserPass.THREE,
};

export const COMMANDS: readonly Command[] = [
  // -------------------------------------------------------------------------
  // 1. hide|show empty description — CommandHideEmptyDescription. Tried
  //    before the generic hide/show ignore rule below. No `isEligibleFor`
  //    override upstream -> base-class default ParserPass.ONE only.
  // @see ~/git/plantuml/.../statediagram/command/CommandHideEmptyDescription.java
  // @see ~/git/plantuml/.../command/SingleLineCommand2.java#isEligibleFor
  // -------------------------------------------------------------------------
  {
    pattern: /^(hide|show)\s+empty\s+description\s*$/i,
    passes: ['one'],
    execute(ps, match) {
      ps.ast.hideEmptyDescription = match[1]!.toLowerCase() === 'hide';
      ps.diagram.setHideEmptyDescription(ps.ast.hideEmptyDescription);
    },
  },

  // -------------------------------------------------------------------------
  // 2. left to right direction | top to bottom direction — CommandRankDir.
  //    No `isEligibleFor` override -> base-class default PASS ONE only.
  // @see ~/git/plantuml/.../command/CommandRankDir.java
  // -------------------------------------------------------------------------
  {
    pattern: /^(left\s+to\s+right|top\s+to\s+bottom)\s+direction\s*$/i,
    passes: ['one'],
    execute(ps, match) {
      ps.ast.rankdir = match[1]!.toLowerCase().startsWith('left') ? 'left-to-right' : 'top-to-bottom';
      // ssd T3: `diagram.getSkinParam().setRankdir(...)`, which the core svek driver reads (CommandRankDir.java:80).
      ps.diagram.getSkinParam().setRankdir(rankdirOf(ps.ast));
    },
  },

  // -------------------------------------------------------------------------
  // 3. Ignore lines: skinparam, scale, comment ('). `title` is
  //    NOT in this list -- it is claimed by the shared annotation matcher
  //    (matchAnnotationCommand, consulted before COMMANDS in parser.ts) so
  //    `title ...`/`title\n...\nend title` lands in `ps.ast.annotations.title`
  //    instead of being silently dropped. 'note' is intentionally NOT in
  //    this list — see the note commands below (rules 10-14); a generic
  //    ignore here would shadow them. No-op bodies, so the pass choice has
  //    no observable effect — PASS ONE picked for consistency with the
  //    other simple/single commands above.
  // -------------------------------------------------------------------------
  // stdd T4a: `scale ...` (`CommandScale*`, `core/scale-command.ts`) -- the exporter's input
  // (`TextBlockExporter.java:205-209`); a rejected line (e.g. `scale 0`) leaves `ast.scale` unset, as class does.
  {
    pattern: /^scale\s/i,
    passes: ['one'],
    execute(ps, match) {
      const spec = matchScaleCommand(match.input);
      if (spec !== undefined) ps.ast.scale = spec;
    },
  },
  {
    // stdd T5a: `hide`/`show` left this list -- they are `CommandHideShow2` (rule 3c below).
    pattern: /^(?:skinparam|scale)\b/i,
    passes: ['one'],
    execute() {
      /* ignored */
    },
  },
  {
    pattern: /^'/,
    passes: ['one'],
    execute() {
      /* comment */
    },
  },

  // -------------------------------------------------------------------------
  // 3a. `!pragma NAME [VALUE]` — CommandPragma, registered on EVERY factory
  //    via CommonCommands.addCommonCommands2 -> addCommonCommands1
  //    (StateDiagramFactory.java:118). T8 (mission dispatch-by-parse-attempt):
  //    a corpus fixture (dobexo-69-zeki749, `!pragma svek_trace on`) newly
  //    refused without this once unrecognised lines stopped being silently
  //    dropped -- upstream accepts it (a real, universally-registered
  //    Command), so this port must too. It defines the pragma on the core
  //    diagram; its other side effects (svgsize, `layout smetana/elk/vizjs`
  //    selection) have no representation in `StateDiagramAST`.
  // @see ~/git/plantuml/.../command/CommandPragma.java:60-69
  // @see ~/git/plantuml/.../command/CommonCommands.java:63
  // -------------------------------------------------------------------------
  {
    pattern: /^!pragma\s+([A-Za-z_][A-Za-z_0-9]*)(?:\s+(.*))?$/,
    passes: ['one'],
    execute(ps, match) {
      // ssd T12: `system.getPragma().define(name, value)` (`CommandPragma.java:122-123` at the pin), read by core (the
      // KERMOR cluster, `DotStringFactory#isKermor`, and the note branch, `CommandFactoryNoteOnEntity.java:337-340`).
      // `svgsize` sets the skin param instead (`:117-121`), which has no state representation.
      const name = match[1]!.toLowerCase();
      if (name !== 'svgsize') ps.diagram.getPragma().define(name, match[2] ?? null);
    },
  },

  // 3a2. `!assume transparent dark|light` -- CommandAssumeTransparent, the
  //      next addCommonCommands2 registration after CommandPragma
  //      (CommonCommands.java:64-65); a no-op upstream. See
  //      core/assume-transparent.ts.
  {
    pattern: RE_ASSUME_TRANSPARENT,
    passes: ['one'],
    execute() {
      /* ignored -- CommandAssumeTransparent.java:74-81 */
    },
  },

  // -------------------------------------------------------------------------
  // 3b. remove|restore <target> — CommandRemoveRestore. This class lives in
  //     the `classdiagram.command` package, NOT `statediagram.command` --
  //     StateDiagramFactory registers it verbatim (same shared
  //     CucaDiagram#removeOrRestore/HideOrShow machinery the class engine
  //     uses). Stored raw; evaluated lazily at the layout-input boundary
  //     (layout.ts -> filterRemovedEntities, state-directives.ts), mirroring
  //     upstream's export-time isRemoved(). No `isEligibleFor` override
  //     upstream -> base-class default ParserPass.ONE only (harmless either
  //     way: directives are just accumulated into a list, not resolved
  //     until export).
  // @see ~/git/plantuml/.../classdiagram/command/CommandRemoveRestore.java:55-90
  // @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:87
  // -------------------------------------------------------------------------
  {
    pattern: /^(remove|restore)\s+(\S.*)$/i,
    passes: ['one'],
    execute(ps, match) {
      const restore = match[1]!.toLowerCase() === 'restore';
      // cms T5: `diagram.removeOrRestore(what, show)` (`CommandRemoveRestore.java:84-90`); the AST keeps the list.
      ps.diagram.removeOrRestore(match[2]!.trim(), restore);
      (ps.ast.removeDirectives ??= []).push({
        kind: 'removerestore',
        action: restore ? 'restore' : 'remove',
        what: match[2]!.trim(),
      });
    },
  },
  // stdd T5a: `hide X`/`show X` -- `CommandHideShow2` (`StateDiagramFactory.java:119`), `WHAT` is
  // `([^%s]+|<<.*>>)` (`CommandHideShow2.java:56-60`) into `CucaDiagram#hideOrShow2` (`:628-631`).
  // `hide empty description` is its own command above; the entity stays in the layout and is drawn
  // through `UHidden` (`SvekResult.java:85,98`), unlike `remove`.
  {
    pattern: /^(hide|show)\s+(\S.*)$/i,
    passes: ['one'],
    execute(ps, match) {
      const show = match[1]!.toLowerCase() === 'show';
      // cms T5: `diagram.hideOrShow2(what, show)` (`CommandHideShow2.java`); the AST keeps the list.
      ps.diagram.hideOrShow2(match[2]!.trim(), show);
      (ps.ast.hideDirectives ??= []).push({
        kind: 'removerestore',
        action: show ? 'show' : 'hide',
        what: match[2]!.trim(),
      });
    },
  },

  // -------------------------------------------------------------------------
  // 4. Concurrent region separator `--`/`||` (one or more repeats).
  //    Must come before transition patterns (which also use `-`/`>`).
  //    CommandConcurrentState#isEligibleFor -> ONE/TWO/THREE (structural;
  //    must replay identically on every pass so nesting stays correct).
  //    Pass ONE allocates a new region; pass TWO (revisiting the SAME
  //    persistent scope) just advances the cursor to the region pass ONE
  //    already allocated at this same textual position -- see
  //    `Scope.regionCursor`'s doc for why a plain re-push would duplicate
  //    regions.
  // @see ~/git/plantuml/.../statediagram/command/CommandConcurrentState.java
  // -------------------------------------------------------------------------
  {
    pattern: /^(--+|\|\|+)\s*$/,
    passes: ['one', 'two', 'three'],
    execute(ps, match, pass) {
      // G11 (mission state-declared-size-fix T10): `Separator.fromChar` (`ConcurrentStates.java:63-89`) reads the
      // FIRST character of the matched run: '|' -> VERTICAL, '-' -> HORIZONTAL, kept on the composite's record on
      // every eligible visit, last write wins (cms T7a moves it onto the entity).
      const owner = currentOwner(ps);
      if (owner !== null) owner.concurrentSeparator = match[1]!.startsWith('|') ? 'VERTICAL' : 'HORIZONTAL';
      // cms T3: the region is the diagram's own `CONCURRENT_STATE` group (one `cpt1` tick, and `CONC<cpt2>` as its
      // name, both reset or replayed per pass exactly as upstream: `CucaDiagram#startingPass` zeroes `cpt2`).
      ps.diagram.concurrentState(undefined, match[1]!.charAt(0), PASS_OF[pass]);
    },
  },

  // -------------------------------------------------------------------------
  // 5. Close composite state/frame block: `}` or `end state` (optional
  //    single space) — CommandEndState closes whatever group is open,
  //    regardless of whether it was opened by `state {`/`state begin` or
  //    `frame {`/`frame begin`. CommandEndState#isEligibleFor -> ONE/TWO/
  //    THREE (structural; must replay every pass).
  // @see ~/git/plantuml/.../statediagram/command/CommandEndState.java
  // -------------------------------------------------------------------------
  {
    pattern: /^(?:\}|end\s?state)\s*$/i,
    passes: ['one', 'two', 'three'],
    execute(ps) {
      // `CommandEndState`: `endGroup()` (a region closes with its composite, `StateDiagram#endGroup`). At root the
      // old scope stack ignored the line; kept until a fixture shows the jar's "No inner state defined".
      if (!ps.diagram.getCurrentGroup().isRoot()) ps.diagram.endGroup();
    },
  },

  // -------------------------------------------------------------------------
  // 6-9. State/frame declarations (composite state, frame, stereotyped leaf,
  //      plain leaf) -- moved to state-commands-declarations.ts (pure move,
  //      500-line file cap; mission A4 Phase L iter 13). See that file for
  //      per-rule citations and the shared ID_ALT/STEREOGROUP_OPT/TAGS_OPT/etc.
  //      grammar fragments.
  // -------------------------------------------------------------------------
  ...DECLARATION_COMMANDS,

  ...NOTE_COMMANDS,

  // -------------------------------------------------------------------------
  // 14b-14c. `json Name { ... }` / `json Name value` — CommandCreateJson /
  //          CommandCreateJsonSingleLine, moved to state-json-commands.ts
  //          (mission A4 Phase L iter 20; that file's own doc for why). Both
  //          classes live in the shared `objectdiagram.command` package,
  //          registered verbatim by StateDiagramFactory right before
  //          CommonCommands.addCommonCommands1 — placed here (after notes,
  //          before rule 15) to mirror that registration order.
  // @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:115-116
  // -------------------------------------------------------------------------
  ...JSON_COMMANDS,

  // -------------------------------------------------------------------------
  // 15. Standalone description line: CODE : text (no `state` keyword) —
  //     CommandAddField. Auto-creates the target state if absent, or
  //     self-references the enclosing composite when CODE names it.
  //     CommandAddField#isEligibleFor -> ParserPass.ONE only.
  // @see ~/git/plantuml/.../statediagram/command/CommandAddField.java
  // -------------------------------------------------------------------------
  {
    pattern: /^(\w+(?:\.\w+)*|"[^"]+")\s*:\s*(.*)$/,
    passes: ['one'],
    execute(ps, match) {
      const raw = match[1]!;
      const code = raw.startsWith('"') ? raw.slice(1, -1) : raw;
      const target = resolveDescriptionTarget(ps, code);
      if (target !== undefined) addDescriptionLine(target, match[2]!.trim());
    },
  },

  // -------------------------------------------------------------------------
  // 16. Transition (forward `-->` and reverse `<--`), with decorations —
  //     see state-transitions.ts for the full grammar. This entry is a
  //     cheap pre-filter (any '<' or '>' — direction-abbreviated arrows
  //     like `-right->` never have two ADJACENT dashes, so a literal
  //     `-->`/`<--` substring test would miss them); `parseTransitionLine`
  //     does the real (anchored) parse against the full trimmed line
  //     (`match.input`) and safely returns `null` for any false-positive
  //     gate match (e.g. a line that merely contains '>' for some other
  //     reason but isn't a transition).
  //     `confirm` runs that same anchored `parseTransitionLine` check
  //     PASS-INDEPENDENTLY (T9, mission unknown-bucket-routing-repair) so a
  //     merely-contains-'<'/'>' line that is NOT a real transition falls
  //     through to `fallbackOrRefuse` (`parser.ts`) instead of being
  //     silently swallowed as "handled" — mirroring upstream's own
  //     `getCandidate`, whose full anchored-regex candidate search runs
  //     every pass, strictly BEFORE `isEligibleFor` is ever consulted.
  //     CommandLinkStateCommon#isEligibleFor -> ParserPass.TWO only -- this
  //     is what makes global by-name reuse (state-parse-state.ts's
  //     `CucaDiagram#quarkInContext`'s countByName reuse) safe: every declaration in the WHOLE
  //     document has already been created (pass ONE) by the time ANY
  //     transition resolves an endpoint here.
  // @see ~/git/plantuml/.../statediagram/command/CommandLinkState.java
  // @see ~/git/plantuml/.../statediagram/command/CommandLinkStateReverse.java
  // @see ~/git/plantuml/.../statediagram/command/CommandLinkStateCommon.java#isEligibleFor
  // @see ~/git/plantuml/.../command/PSystemCommandFactory.java:169-175
  // -------------------------------------------------------------------------
  {
    pattern: /[<>]/,
    passes: ['two'],
    confirm(match) {
      return parseTransitionLine(match.input) !== null;
    },
    execute(ps, match) {
      const parsed = parseTransitionLine(match.input);
      if (parsed === null) return;
      const { rawLabel, ...rest } = parsed;

      // A dotted endpoint's RESOLVED canonical id (the LEAF segment's own
      // local name, e.g. "I" for "S.I") can differ from the raw written
      // text -- `Transition.from`/`.to` must carry the id that actually
      // matches a real `State.id` in the tree (downstream FlatLink/
      // isAutarkic/DOT-endpoint resolution matches by exact id string), not
      // the as-written text. `endpointEntity` returns `undefined` only for the
      // `'[*]'` sentinel, which stays literal (mission A4 Phase L iter 10).
      const fromEntity = endpointEntity(ps, rest.from, true);
      const toEntity = endpointEntity(ps, rest.to, false);
      const fromState = ps.stateOf.get(fromEntity);
      const toState = ps.stateOf.get(toEntity);
      const ends = [fromEntity, toEntity] as const;

      const labelParts = parseLabel(rawLabel);
      const t: Transition = {
        ...rest,
        from: fromState?.id ?? rest.from,
        to: toState?.id ?? rest.to,
        ...labelParts,
      };
      // snl D3: `executeArg`'s branch (`CommandLinkStateCommon.java:190-196`): node style and a label whose
      // `Display#toString().trim()` is not empty build the label leaf and two links instead.
      if (rawLabel.trim() !== '' && shouldUseNodeStyle(t.arrowStyle, ps.transitionLabels.edgeLabelStyle)) {
        const sourceName = endpointName(ps, t.from, true);
        createTransitionWithIntermediateNode(
          ps,
          {
            sourceName,
            targetName: endpointName(ps, t.to, false),
            transition: t,
            rawLabel,
          },
          ends,
        );
        return;
      }
      emitTransition(ps, t, ends, rawLabel);
    },
  },

  // -------------------------------------------------------------------------
  // 17. set separator <value> | set namespaceseparator <value> —
  //     CommandNamespaceSeparator. `none`/`null` (case-insensitive) disables
  //     dotted-id splitting entirely (`ParseState.separator = null`); any
  //     other bare token becomes the new separator (state diagrams default
  //     to `.` -- StateDiagram.java:62). No `isEligibleFor` override
  //     upstream -> base-class default ParserPass.ONE only; every corpus
  //     fixture writes this pragma before any declaration, so pass ONE's
  //     own declarations already see the final value (`ParseState.separator`
  //     doc, state-parse-state.ts).
  // @see ~/git/plantuml/.../classdiagram/command/CommandNamespaceSeparator.java
  // -------------------------------------------------------------------------
  {
    pattern: /^set\s+(?:separator|namespaceseparator)\s+(\S+)\s*$/i,
    passes: ['one'],
    execute(ps, match) {
      const raw = match[1]!;
      // `CommandNamespaceSeparator.java:105-108`.
      ps.diagram.setNamespaceSeparator(/^(?:none|null)$/i.test(raw) ? undefined : raw);
    },
  },
];

/** `cmd.execute`, a refusal it throws without a line (`state-parse-resolve.ts#refuse`) becoming this line's. */
export function executeCommand(ps: ParseState, cmd: Command, match: RegExpExecArray, pass: Pass): void {
  try {
    cmd.execute(ps, match, pass);
  } catch (err) {
    if (!(err instanceof DiagramRefusal) || err.line !== undefined) throw err;
    ps.executionError = err.message;
  }
}
