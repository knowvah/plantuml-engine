/**
 * Directive-style commands for the descriptive diagram dispatch table
 * (rules 1-4 of the original command-table.ts COMMANDS array): comment
 * lines, `newpage`, direction directives, `skinparam linetype`, `set
 * separator`, `!pragma kermor`, `scale`, `hide`/`show` (portion and entity
 * forms plus the blanket ignore), `remove`/`restore`, `together { }`, and
 * the closing-brace pop. Split out of command-table.ts to stay under the
 * line cap; order preserved (spread first in COMMANDS).
 */

import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import { all, byStereotype } from '../../core/abel/EntityGenderUtils.js';
import { EntityPortion, getEntityPortion } from '../../core/abel/EntityPortion.js';
import { PragmaKey } from '../../core/skin/PragmaKey.js';
import type { Command } from './command-table-types.js';
import { startNewPage } from './parse-state.js';
import { removeMatching, removeMatchingLinks } from './element-grammar.js';
import { matchScaleCommand } from '../../core/scale-command.js';
import { RE_ASSUME_TRANSPARENT } from '../../core/assume-transparent.js';
import { cleanId } from './parse-helpers.js';
import { leafDisplayName } from './namespace-groups.js';
import { recordsByName } from './parse-state-entities.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { DescriptiveNode } from './ast.js';
import { addUrl } from './description-entity-attributes.js';
import type { ParseState } from './parse-state.js';

// ---------------------------------------------------------------------------
// Module-level regex constants
// Lizard 1.23.0 miscounts brace depth for $ inside /regex/ in function bodies.
// ---------------------------------------------------------------------------

const RE_SKINPARAM_LINETYPE = new RegExp('^skinparam\\s+linetype\\s+(ortho|polyline)\\b', 'i');
/** `left to right direction` — CommandRankDir.java sets skinparam Rankdir=LR. */
const RE_LEFT_TO_RIGHT_DIRECTION = /^left\s+to\s+right\s+direction\b/i;
/** `top to bottom direction` — the default, so it only undoes a `left to right direction` above it. */
const RE_TOP_TO_BOTTOM_DIRECTION = /^top\s+to\s+bottom\s+direction\b/i;
/** `set separator <sep>` / `set namespaceseparator <sep>`
 *  (CommandNamespaceSeparator.java:58-69) — SEPARATOR is `(?:none|null)` or
 *  any non-space run (CommandLinkClass.getSeparator()). */
const RE_SET_SEPARATOR = /^set\s+(?:separator|namespaceseparator)\s+(\S+)\s*$/i;

/** `hide|show [<<label>>] [empty] PORTION` (classdiagram/command/
 *  CommandHideShowByGender.java) -- scoped to what description diagrams
 *  observably render: the STEREOTYPE portion only (see ledger.md
 *  I-hideshow for the FIELD/METHOD/MEMBER/CIRCLED_CHARACTER portions this
 *  port has no rendering target for at all -- `hide empty attributes`,
 *  zanibo-14-sami874, matches here but resolves to a documented no-op in
 *  the rule below). `<<label>>` may contain spaces (`<<shared lib>>`);
 *  "empty" is matched but changes NOTHING for description diagrams --
 *  `CommandHideShowByGender#executeDescriptionDiagram` never reads the
 *  EMPTY capture group at all (java:169-213), a faithfully-preserved
 *  upstream quirk, not a gap in this port. Must be tried BEFORE
 *  RE_HIDE_SHOW_ENTITY below -- upstream registers CommandHideShowByGender
 *  before CommandHideShow2 (CommonCommands.addCommonHides runs inside
 *  addCommonCommands1, BEFORE DescriptionDiagramFactory's own
 *  `cmds.add(new CommandHideShow2())`), so a line ending in a PORTION
 *  keyword is claimed by this rule first. */
const RE_HIDE_SHOW_PORTION =
  /^(hide|show)\s+(?:<<(.*)>>\s+)?(?:empty\s+)?(members?|attributes?|fields?|methods?|circles?|circled?|stereotypes?)\s*$/i;

/** `hide|show WHAT` entity-visibility form (classdiagram/command/
 *  CommandHideShow2.java) -- `*` (whole diagram), `$tag`
 *  (isApplyableTag), bare id (isApplyable's fullName match), or
 *  `<<label>>` (isApplyableStereotype -- ENTITY-level: hides the WHOLE
 *  entity, distinct from the PORTION form above, which hides only its
 *  guillemet TEXT). See RE_HIDE_SHOW_PORTION's doc comment for why this
 *  must be tried second. */
const RE_HIDE_SHOW_ENTITY = /^(hide|show)\s+(<<[^>]+>>|\S+)\s*$/i;

/** `url [of|for] CODE [is] [[url]]` (classdiagram/command/CommandUrl.java,
 *  registered on DescriptionDiagramFactory verbatim, `:87` — the SAME
 *  `Command` class the class engine ports in `class-url-command.ts`).
 *  CODE is a bare `[%pLN_.]+` token or a quoted string; `of`/`for` and `is`
 *  are both optional keywords; the bracket allows a single embedded `]`
 *  (not `]]`), mirroring `UrlBuilder.MANDATORY`'s own token shape (see
 *  `parse-helpers-strings.ts`'s `RE_INLINE_URL_TOKEN`).
 *  @see ~/git/plantuml/.../classdiagram/command/CommandUrl.java:62-75 */
const RE_URL_STATEMENT = new RegExp(
  '^url\\s*(?:of|for)?\\s+([\\p{L}\\p{N}_.]+|"[^"]+")\\s+(?:is\\s*)?' + '(\\[\\[[^\\]]*(?:\\][^\\]]+)*\\]\\])\\s*$',
  'iu',
);

/**
 * `CommandUrl`'s target: `quarkInContext(true, cleanId(code))` and its entity, with the quark's name for the refusal.
 * A name the separator makes bad has no entity.
 * Core `quarkInContextSafe` is `net/atmp/CucaDiagram.java:250-288`.
 */
function resolveUrlTarget(state: ParseState, id: string): { entity: Entity; node: DescriptiveNode } | undefined {
  const quark = state.diagram.quarkInContextSafe(true, id);
  if (quark.isFail()) return undefined;
  const entity = quark.get().getData();
  const node = entity === undefined ? undefined : state.diagram.getNode(entity);
  return entity === undefined || node === undefined ? undefined : { entity, node };
}

/**
 * `CommandEndPackage` (`diagram.endGroup()`): leaves the current group or `together` block. A `}` with only the root
 * on the stack is ignored, as before this move (upstream pops the root, `CucaDiagram.java:367-374`, and fails on the
 * next `getCurrentGroup`; no fixture has one yet).
 */
function endGroup(state: ParseState): void {
  const d = state.diagram;
  if (d.currentTogether() === undefined && d.getCurrentGroup().isRoot()) return;
  d.endGroup();
}

/** `svgsize` sets the skin param in place of the pragma, which nothing here reads. @see CommandPragma.java:110-114 */
const SVG_SIZE = 'svgsize';

/** `system.getPragma().define(name, value)`, the name lower-cased. @see CommandPragma.java:108, 116 */
function definePragma(state: ParseState, name: string, value: string | undefined): void {
  const key = name.toLowerCase();
  if (key !== SVG_SIZE) state.diagram.getPragma().define(key, value ?? null);
}

export const DIRECTIVE_COMMANDS: readonly Command[] = [
  // 1. Comment lines
  {
    pattern: /^'/,
    execute() {
      /* ignore */
    },
  },

  // 1b. `newpage` (CommandNewpage) — finalize the current page, start a
  //     fresh one. See startNewPage's doc comment.
  {
    pattern: /^newpage\s*$/i,
    execute(state) {
      startNewPage(state);
    },
  },

  // 2. Direction directives — must precede the general ignore rule (3) since
  //    both patterns would otherwise match. each sets the skin param's
  //    rankdir, so the last one wins (CommandRankDir.java:77-81).
  {
    pattern: RE_LEFT_TO_RIGHT_DIRECTION,
    execute(state) {
      state.ast.rankdir = 'LR';
      state.diagram.getSkinParam().setRankdir(Rankdir.LEFT_TO_RIGHT);
    },
  },
  {
    pattern: RE_TOP_TO_BOTTOM_DIRECTION,
    execute(state) {
      delete state.ast.rankdir;
      state.diagram.getSkinParam().setRankdir(Rankdir.TOP_TO_BOTTOM);
    },
  },

  // 2b. skinparam linetype ortho|polyline — svek routes edge labels through
  //     xlabel under ortho (SvekEdge.java:434-441). Must precede rule 3.
  {
    pattern: RE_SKINPARAM_LINETYPE,
    execute(state, match) {
      state.ast.linetype = match[1]!.toLowerCase() as 'ortho' | 'polyline';
    },
  },

  // 2c. `set separator <sep>` / `set namespaceseparator <sep>`
  //     (CommandNamespaceSeparator.java) — mirrored onto `state.ast` (not
  //     just `state`) so `layoutDescription` can read it; see
  //     `ast.ts#DescriptionDiagramAST.namespaceSeparator`'s doc for why the
  //     default is `null`, not ".". Must precede rule 3 (the general
  //     `skinparam|hide|show` ignore) — the `set` verb overlaps no other
  //     rule, but is placed with its sibling directives for readability.
  {
    pattern: RE_SET_SEPARATOR,
    execute(state, match) {
      const value = match[1]!;
      const sep = /^(?:none|null)$/i.test(value) ? null : value;
      state.diagram.setNamespaceSeparator(sep ?? undefined);
      state.ast.namespaceSeparator = sep;
    },
  },

  // 2e. `!pragma kermor on` (skin/PragmaKey.java:55) -- svek's alternate
  //     cluster/note DOT-emission path (ClusterDotStringKermor.java,
  //     Cluster.java:598-612). The diagram's pragma is the one record of it.
  {
    pattern: /^!pragma\s+kermor(?:\s+(.*))?$/i,
    execute(state, match) {
      definePragma(state, 'kermor', match[1]);
    },
  },

  // 2e0. `p.isTrue(PragmaKey.SVG_INTERACTIVE)` (`TextBlockExporter.java:299-304`, `Pragma.java:85-88`): the last wins.
  {
    pattern: /^!pragma\s+svginteractive(?:\s+(\S+))?\s*$/i,
    execute(state, match) {
      definePragma(state, 'svginteractive', match[1]);
      const value = match[1]?.toLowerCase();
      state.ast.svgInteractive = value === 'true' || value === 'on';
    },
  },

  // 2e0b. `!pragma layout smetana`: laid out with dot-engine (ruling 2026-08-09), drawn in Smetana's node order.
  //       `system.setUseSmetana(true)` (CommandPragma.java:126-127) is what the core pass reads to draw as
  //       `CucaDiagramFileMakerSmetana` does: a `SmetanaEdge` per link, no node polygon.
  {
    pattern: /^!pragma\s+layout\s+smetana\s*$/i,
    execute(state) {
      definePragma(state, 'layout', 'smetana');
      state.diagram.setUseSmetana(true);
      state.ast.smetanaDrawOrder = true;
    },
  },

  // 2e1. `!pragma layout elk` (cdd8 T3b) -- `CommandPragma#executeArg` calls
  //      `system.setUseElk(true)` (CommandPragma.java:128-129, inside
  //      `!TeaVM.isTeaVM()`), which `CucaDiagram#getCucaDiagramFileMaker`
  //      reads first (CucaDiagram.java:478-479) to swap in
  //      `CucaDiagramFileMakerElk`. Captured onto `ast.layoutEngine`. Must
  //      precede the general `!pragma NAME` fallback below.
  {
    pattern: /^!pragma\s+layout\s+elk\s*$/i,
    execute(state) {
      definePragma(state, 'layout', 'elk');
      state.ast.layoutEngine = 'elk';
    },
  },

  // 2e1b. `!pragma useIntermediatePackages true|false` -- `PragmaKey.USE_INTERMEDIATE_PACKAGES`, read by
  //       `DescriptionDiagram#checkFinalError` (:93-94); see namespace-pack.ts. Must precede the
  //       general `!pragma NAME` fallback below.
  {
    pattern: /^!pragma\s+useIntermediatePackages\s+(true|false)\s*$/i,
    execute(state, match) {
      state.diagram.getPragma().define(PragmaKey.USE_INTERMEDIATE_PACKAGES, match[1]!.toLowerCase());
    },
  },

  // 2e2. `!pragma NAME [VALUE]` — CommandPragma, registered on EVERY factory
  //      via CommonCommands.addCommonCommands1 (DescriptionDiagramFactory
  //      .java:87). T13 (dispatch-by-parse-attempt): `!pragma svek_trace on`
  //      / `!pragma horizontalLineBetweenDifferentPackageAllowed` /
  //      `!pragma graphattributes ...` / `!pragma aspect 2,5` / `!pragma
  //      layout elk` are all real, universally-registered Commands upstream
  //      accepts -- newly refused once unrecognised lines stopped being
  //      silently dropped. It defines the pragma on the core diagram, as core
  //      `CommandPragma` does. Must follow the rules above, which also set an AST field:
  //      this one is the fallback for every OTHER pragma name.
  // @see ~/git/plantuml/.../command/CommandPragma.java:60-69
  // @see ~/git/plantuml/.../command/CommonCommands.java:63
  {
    pattern: /^!pragma\s+([A-Za-z_][A-Za-z_0-9]*)(?:\s+(.*))?$/,
    execute(state, match) {
      definePragma(state, match[1]!, match[2]);
    },
  },

  // 2e3. `!assume transparent dark|light` -- CommandAssumeTransparent, the
  //      next addCommonCommands2 registration after CommandPragma
  //      (CommonCommands.java:64-65); a no-op upstream. See
  //      core/assume-transparent.ts.
  {
    pattern: RE_ASSUME_TRANSPARENT,
    execute() {
      /* ignored -- CommandAssumeTransparent.java:74-81 */
    },
  },

  // 2f. `scale ...` directive (net/sourceforge/plantuml/command/
  //     CommandScale*.java, 6 forms -- see scale-command.ts's module doc
  //     for the full mechanism and jar Java citations). A loose trigger
  //     regex gates entry into this slot; the real 6-way grammar lives in
  //     the shared `matchScaleCommand` (`match.input` is always the exact
  //     `line` this table was dispatched against -- RegExpExecArray's own
  //     `.input` field, never re-derived). An unrecognized/rejected scale
  //     line (e.g. `scale 0`) leaves `state.ast.scale` unset, the same
  //     no-op disposition rule 3b's `remove`/`restore` already established
  //     for an input its own upstream command would itself reject.
  {
    pattern: /^scale\s/i,
    execute(state, match) {
      const spec = matchScaleCommand(match.input);
      if (spec !== undefined) state.ast.scale = spec;
    },
  },

  // 2g. `hide|show [<<label>>] PORTION` (CommandHideShowByGender.java:181-225).
  //     The core diagram takes every portion; the AST keeps the stereotype
  //     rules only, the one portion description's drawing reads (ledger.md
  //     I-hideshow). Must precede rule 2h (RE_HIDE_SHOW_ENTITY's doc comment
  //     explains why).
  {
    pattern: RE_HIDE_SHOW_PORTION,
    execute(state, match) {
      const show = match[1]!.toLowerCase() === 'show';
      const gender = match[2] === undefined ? all() : byStereotype(`<<${match[2]}>>`);
      const portion = getEntityPortion(match[3]!);
      // `diagram.hideOrShow(gender, portion, show)` (CommandHideShowByGender.java:223): read by the core cluster
      // header.
      state.diagram.hideOrShow(gender, portion, show);
      if (portion !== EntityPortion.STEREOTYPE) return;
      // GENDER `\<\<.*\>\>` is compared verbatim against the label
      // (CucaDiagram.java:608-616 `gender.equals(label)`), so no trim.
      const pattern = match[2];
      state.ast.stereotypeVisibilityRules ??= [];
      const rule: { pattern?: string; show: boolean } = { show };
      if (pattern !== undefined) rule.pattern = pattern;
      state.ast.stereotypeVisibilityRules.push(rule);
    },
  },

  // 2h. `hide|show <id|$tag|*|<<stereotype>>>` (mission G1 I-hideshow) --
  //     whole-entity draw-time visibility (CommandHideShow2.java). A LAZY
  //     rule list (core `Entity#isHidden` folds it when asked, unlike
  //     remove/restore's parse-time-incremental marker below).
  {
    pattern: RE_HIDE_SHOW_ENTITY,
    execute(state, match) {
      const show = match[1]!.toLowerCase() === 'show';
      const what = match[2]!.trim();
      // CommandHideShow2.java: `diagram.hideOrShow2(what, show)`, evaluated lazily by `isHidden` (cmde T8). The
      // AST keeps listing the rule, unread by layout, so the snapshot stays field-identical.
      state.diagram.hideOrShow2(what, show);
      state.ast.hideShowRules ??= [];
      state.ast.hideShowRules.push({ what, show });
    },
  },

  // 2i. `url [of|for] CODE [is] [[url]]` — CommandUrl.java, the standalone
  //     statement that attaches a url to an already-declared entity. T13
  //     (dispatch-by-parse-attempt): `url of APP is [[...]]` / `url for Foo
  //     is [[...]]` are real, registered Commands upstream accepts, newly
  //     refused once unrecognised lines stopped being silently dropped.
  //     `entity.addUrl(url)` (java:104) sets the entity's url, and the raw
  //     `[[…]]` token on the resolved node (`DescriptiveNode.url`, which the
  //     leaf renderer reads), and REPLACES any inline one -- the jar draws
  //     the anchor (component/givape-84-xano421, tukipe-82-ziva562; the
  //     target may be a group). `quarkInContext(true, …)` (java:91) is
  //     `resolveUrlTarget`. `quark.getData() == null` (java:93-94) is an
  //     execution error (D1) -- an unresolved target refuses, matching the
  //     port's other execution-error precedent (parser.ts's
  //     port/portin/portout case, `CommandCreateElementFull.java:316-317`).
  // @see ~/git/plantuml/.../classdiagram/command/CommandUrl.java:62-101
  {
    pattern: RE_URL_STATEMENT,
    execute(state, match) {
      const rawCode = match[1]!;
      const id = cleanId(rawCode.startsWith('"') ? rawCode.slice(1, -1) : rawCode);
      const target = resolveUrlTarget(state, id);
      if (target === undefined)
        state.executionError = `${leafDisplayName(id, state.diagram.getNamespaceSeparator())} does not exist`; // quark.getName()
      else {
        target.node.url = match[2]!;
        addUrl(state, target.entity, target.node);
      }
    },
  },

  // 3. Ignored directive: skinparam. `title` used to be ignored here too;
  //    it is now consumed by the shared annotation matcher at the
  //    top-level dispatch point in parser.ts#processLine, BEFORE this
  //    table is ever tried (mission G0b/T6, decisions.md D3). `hide`/
  //    `show` were ALSO folded into this blanket ignore until mission G1
  //    I-hideshow (rules 2g/2h above) split out the corpus-exercised
  //    forms -- this now only catches skinparam plus any hide/show shape
  //    neither rule above claims (`@unlinked`, the `-class` command
  //    variants, a type-keyword GENDER on the portion form -- zero corpus
  //    reach for `hide`/`show`, see ledger.md I-hideshow).
  {
    pattern: /^(?:skinparam|hide|show)\b/i,
    execute() {
      /* ignore */
    },
  },

  // 3b. `remove|restore <id|$tag|*>` — CommandRemoveRestore.java. A LAZY
  //     marker (upstream isRemoved evaluates at print time): the note
  //     cascade and the filtering are core `Entity#isRemoved`'s.
  {
    pattern: /^(remove|restore)\s+(\S+)\s*$/i,
    execute(state, match) {
      const isRemove = match[1]!.toLowerCase() === 'remove';
      // CommandRemoveRestore.java: `diagram.removeOrRestore(what, show)`, `show` being `restore` (cmde T8). The AST
      // markers below are unread by layout since then, kept so the snapshot stays field-identical.
      state.diagram.removeOrRestore(match[2]!.trim(), !isRemove);
      if (match[2]!.toLowerCase() === '@unlinked') {
        if (isRemove) state.ast.removeUnlinked = true;
        else delete state.ast.removeUnlinked;
        return;
      }
      removeMatching(match[2]!, recordsByName(state), isRemove);
      // Link.isRemoved (net/sourceforge/plantuml/abel/Link.java:492-498):
      // the SAME <<stereotype>> pattern independently removes LINKS
      // carrying that stereotype, regardless of node.removed above -- a
      // no-op for id/$tag/* forms (removeMatchingLinks only matches
      // `<<...>>`-shaped `what`, mirroring HideOrShow.isApplyable
      // (Stereotype) never matching a non-stereotype `what`).
      removeMatchingLinks(match[2]!, state.ast.links, isRemove);
    },
  },

  // 3c. `together {` — groups elements for layout proximity WITHOUT a
  //     visible container (CommandTogether.java). A transparent frame:
  //     children fall through to the enclosing container's array and the
  //     closing `}` pops it like any block; cdd3-T18 records its members
  //     for svek's `clusterNtK` subgraph (core `svek-togethers.ts`).
  {
    pattern: /^together\s*\{\s*$/i,
    execute(state) {
      state.diagram.gotoTogether();
    },
  },

  // 4. Closing brace — pops the current container
  {
    pattern: /^\}\s*$/,
    execute(state) {
      endGroup(state);
    },
  },
];
