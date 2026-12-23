/**
 * Directive-style commands for the class diagram dispatch table (rules
 * 1-3b of the original class-commands.ts COMMANDS array): comment/no-op
 * lines, rankdir, skinparam/allowmixing no-ops, `scale` (cdd-T29: captured
 * into `ClassDiagramAST.scale`, no longer a no-op -- see D4,
 * `plans/class-divergence-drive/decisions.md`), `set separator`,
 * `!pragma`, `newpage`, `hide`/`show`, and
 * `remove`/`restore`. Split out of class-commands.ts to stay under the
 * line cap; order preserved (spread first in COMMANDS).
 */
import { runRemoveRestoreCommand } from './class-hide-commands.js';
import { CommandControl } from '../../core/command/CommandControl.js';
import { CommandPragma } from '../../core/command/CommandPragma.js';
import { CommandRankDir } from '../../core/command/CommandRankDir.js';
import { ParserPass } from '../../core/command/ParserPass.js';
import { StringLocated } from '../../core/tim/StringLocated.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import { RE_ASSUME_TRANSPARENT } from '../../core/assume-transparent.js';
import type { ClassDiagram } from './ClassDiagram.js';
import type { Command } from './class-command-types.js';
import { commandLocation, refuseExecution, refuseSyntax, type ParseState } from './class-parse-state.js';
import { executeHideShow } from './class-hideshow-dispatch.js';
import { startNewPage } from './parser.js';
import { matchScaleCommand } from '../../core/scale-command.js';

const PRAGMA = new CommandPragma<ClassDiagram>();

/**
 * Runs core's `CommandPragma` on the line: it defines the pragma on the core diagram, whose readers (`checkFinalError`,
 * the svek driver) ask it, and picks the engine of the whole document (`CucaDiagram.java:478-481`), which the
 * projection reads into `ClassDiagramAST.layoutEngine`.
 */
function executePragma(state: ParseState, line: string): void {
  const located = new StringLocated(line, commandLocation(state));
  const result = PRAGMA.execute(state.diagram, located, ParserPass.ONE);
  if (!result.isOk()) refuseExecution(state, result.getError());
}

const RANK_DIR = new CommandRankDir();

/** Runs core's `CommandRankDir` on the line, and gives its answer to `ast.rankdir`, which class's own layout reads. */
function executeRankDir(state: ParseState, line: string): void {
  const located = new StringLocated(line, commandLocation(state));
  if (RANK_DIR.isValid(located) !== CommandControl.OK) return refuseSyntax(state);
  RANK_DIR.execute(state.diagram, located, ParserPass.ONE);
  if (state.diagram.getSkinParam().getRankdir() === Rankdir.LEFT_TO_RIGHT) state.ast.rankdir = 'LR';
  else delete state.ast.rankdir;
}

/**
 * Order matters: patterns are tested top-to-bottom; first match wins.
 */
export const DIRECTIVE_COMMANDS: readonly Command[] = [
  // 1. Ignore: comments starting with '
  {
    pattern: /^'/,
    execute() {
      /* no-op */
    },
  },

  // 1b. `left to right direction` / `top to bottom direction` (core `CommandRankDir`): each sets the skin param's
  //     rankdir, so the last one wins. Precedes the skinparam/title ignore so it is consumed here.
  {
    pattern: /^(?:left\s+to\s+right|top\s+to\s+bottom)\s+direction\b/i,
    execute: (state, match) => executeRankDir(state, match.input),
  },

  // 2. Ignore: skinparam lines (`skinparam dpi` is T30's scope, not this
  //    task's). `title` is NOT ignored here -- it is claimed by the shared
  //    annotation matcher (matchAnnotationCommand, called before COMMANDS
  //    in parser.ts) so `title ...`/`title\n...\nend title` lands in
  //    `state.ast.annotations.title` instead of being silently dropped.
  {
    pattern: /^skinparam\b/i,
    execute() {
      /* no-op */
    },
  },

  // 2z. `scale ...` directive (net/sourceforge/plantuml/command/
  //     CommandScale*.java, 6 forms -- see scale-command.ts's module doc
  //     for the full mechanism and jar Java citations). A loose trigger
  //     regex gates entry into this slot; the real 6-way grammar lives in
  //     the shared `matchScaleCommand` (`match.input` is always the exact
  //     `line` this table was dispatched against -- RegExpExecArray's own
  //     `.input` field, never re-derived). An unrecognized/rejected scale
  //     line (e.g. `scale 0`) leaves `state.ast.scale` unset, the same
  //     no-op disposition rule 3b's `remove`/`restore` already established
  //     for an input its own upstream command would itself reject. Mirrors
  //     `description/command-table-directives.ts`'s rule 2f and
  //     `sequence/command-common.ts#scaleCommand` verbatim.
  {
    pattern: /^scale\s/i,
    execute(state, match) {
      const spec = matchScaleCommand(match.input);
      if (spec !== undefined) state.ast.scale = spec;
    },
  },

  // 2a. allow_mixing / allowmixing — upstream `CommandAllowMixing` flips a
  //     flag on the diagram, and `CommandCreateElementFull2`'s
  //     Mode.NORMAL_KEYWORD registration REFUSES a descriptive leaf without
  //     it. This used to be a no-op ("the class parser renders descriptive
  //     elements unconditionally"), which is exactly the permissiveness
  //     divergence SI10's T3 measured: the jar returns an error page for
  //     `class Foo` + `actor Bob`, this port rendered a diagram.
  {
    pattern: /^allow_?mixing\s*$/i,
    execute(state) {
      state.allowMixing = true;
    },
  },

  // 2a-bis. `layout_new_line` (CommandLayoutNewLine), registered right after CommandAllowMixing upstream
  //     (ClassDiagramFactory.java:124-125). `executeArg` calls `diagram.layoutNewLine()` (`ClassDiagram.java:67-70`),
  //     whose raw-layout counter is stamped on every entity created after it (`CucaDiagram#reallyCreateLeaf`).
  //     @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLayoutNewLine.java:76-79
  {
    pattern: /^layout_new_line\s*$/i,
    execute(state) {
      state.diagram.layoutNewLine();
    },
  },

  // 2b. Namespace separator directive: `set namespaceSeparator ::`,
  //     `set separator .`, or `set separator none` (disables splitting);
  //     the core diagram owns it (`HideOrShow.match` strips at
  //     `Plasma.MAGIC_SEPARATOR`, cmc T8).
  {
    pattern: /^set\s+(?:namespace)?separator\s+(\S+)\s*$/i,
    execute(state, match) {
      // CommandNamespaceSeparator.java:72-78: `none` and `null` are a null separator.
      const value = match[1]!;
      state.diagram.setNamespaceSeparator(/^(?:none|null)$/i.test(value) ? undefined : value);
    },
  },

  // 2c. `!pragma NAME [VALUE]` (CommandPragma), registered on EVERY factory via CommonCommands.addCommonCommands2 ->
  //     addCommonCommands1 (ClassDiagramFactory.java:169): {@link executePragma}.
  //     @see ~/git/plantuml/.../command/CommandPragma.java:60-69,101-140
  //     @see ~/git/plantuml/.../command/CommonCommands.java:63
  {
    pattern: /^!pragma\s+([A-Za-z_][A-Za-z_0-9]*)(?:\s+(.*))?$/i,
    execute: (state, match) => executePragma(state, match.input),
  },

  // 2c-ter. `rotate` (CommandRotate) / `!assume transparent (dark|light)`
  //     (CommandAssumeTransparent) / `minwidth <digits>` (CommandMinwidth) /
  //     `page NxM` (CommandPage) -- all four registered via
  //     CommonCommands.addCommonCommands2 alongside CommandPragma above
  //     (CommonCommands.java:64,71-73). T14: each newly refused once
  //     unrecognised lines stopped being silently dropped
  //     (cexibu-81-bize688 `rotate`; lelabe-72-zate295 `!assume transparent
  //     dark`; pisake-59-jugi837 `minwidth 500`; tucesi-19-xato263 `page
  //     1x2`). Every one of the four is a genuine upstream no-op: `rotate`'s
  //     `executeArg` returns `ok()` unconditionally (CommandRotate.java:52-54);
  //     `!assume transparent`'s body is entirely commented out
  //     (CommandAssumeTransparent.java:74-80); `minwidth`'s
  //     `diagram.setMinwidth(minwidth)` call is commented out
  //     (CommandMinwidth.java:74-76); `page NxM` calls
  //     `system.setSplitPagesHorizontal/Vertical` (CommandPage.java:92-93),
  //     which controls how a SINGLE rendered diagram is chopped into
  //     multiple PRINTED/exported image files -- a concern of PlantUML's
  //     multi-file output driver, not of the one in-memory SVG this port's
  //     `renderSync` always produces, so it has no representation here
  //     either.
  //     @see ~/git/plantuml/.../command/CommandRotate.java:56-59,52-54
  //     @see ~/git/plantuml/.../command/CommandAssumeTransparent.java:54-62,74-81
  //     @see ~/git/plantuml/.../command/CommandMinwidth.java:54-59,71-77
  //     @see ~/git/plantuml/.../command/CommandPage.java:54-63,83-95
  {
    pattern: /^rotate\s*$/i,
    execute() {
      /* upstream no-op -- see rule 2c-ter's doc comment */
    },
  },
  {
    pattern: RE_ASSUME_TRANSPARENT,
    execute() {
      /* upstream no-op -- see rule 2c-ter's doc comment */
    },
  },
  {
    pattern: /^minwidth\s+\d+\s*$/i,
    execute() {
      /* upstream no-op -- see rule 2c-ter's doc comment */
    },
  },
  {
    pattern: /^page\s+\d+\s*x*\s*\d+\s*$/i,
    execute() {
      /* no representation in a single-SVG renderer -- see rule 2c-ter's doc comment */
    },
  },

  // 2d. `newpage` (CommandNewpage) — finalize the current page and start an
  //     entirely fresh, empty diagram; every subsequent command mutates the
  //     new page. See parser.ts#startNewPage for the field-reset mechanism.
  {
    pattern: /^newpage\s*$/i,
    execute(state) {
      startNewPage(state);
    },
  },

  // 3. hide/show: `CommandHideShowByVisibility`, `CommandHideShowByGender`, `CommandHideShow2` on the diagram (cmc
  //    T8, `class-hideshow-dispatch.ts`). They gate drawing only, never the svek DOT export: a hidden entity keeps its
  //    node (oracle: doseko-41's `hide *`+`show $z` DOT equals directive-free sevaxa-72).
  {
    // G2 N21: `-class` is a literal alternate spelling upstream accepts
    // for BOTH keywords (`CommandHideShow2.java`'s own regex: `(hide|hide-
    // class|show|show-class)`), so this gate must not require whitespace
    // right after "hide"/"show" (jar-verified against `nekali-92-loda300`).
    pattern: /^(hide|show)(-class)?\s/i,
    execute: executeHideShow,
  },

  // 3b. remove/restore (`CommandRemoveRestore`, cmc T8): `CucaDiagram#removeOrRestore` on the diagram; the export
  //     skips what `isRemoved()` answers (`Entity#isRemoved`).
  //     @see ~/git/plantuml/.../classdiagram/command/CommandRemoveRestore.java:55-90
  {
    pattern: /^(remove|restore)\s+(\S.*)$/i,
    execute(state, match) {
      runRemoveRestoreCommand(state, match.input);
    },
  },
];
