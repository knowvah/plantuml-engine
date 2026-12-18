/**
 * `map` declaration command for the class diagram parser (mission
 * object-dot-sync T3 — `CommandCreateMap` + `BodierMap`).
 *
 * Upstream has no separate map/object-diagram engine (see
 * class-object-commands.ts's file doc for the same point about `object`):
 * `ClassDiagramFactory` registers `CommandCreateMap` directly alongside the
 * class commands. `map` is ALWAYS multi-line — upstream has no single-line
 * map command (`CommandCreateMap extends CommandMultilines2`, no sibling
 * single-line class) — so, unlike `object`, there is only one opener here.
 *
 * Body lines (`key => value` / `key *-> dest`) are collected via
 * `parser.ts#pendingBodyId`, the same mechanism `class X { ... }` and
 * `object Foo { ... }` bodies use, but routed to {@link applyMapBodyLine}
 * (parser.ts#handlePendingBodyLine dispatches by the target classifier's
 * `kind`) instead of `parseMemberLine`/`parseObjectField` — a map row is a
 * `MapRow` (ast.ts), not a `Member`.
 *
 * Split into its own module (mirrors class-object-commands.ts's own split
 * from class-commands.ts) to keep both files under the repo's
 * 500-line-per-file cap.
 *
 * @see ~/git/plantuml/.../objectdiagram/command/CommandCreateMap.java
 * @see ~/git/plantuml/.../cucadiagram/BodierMap.java
 * @see ~/git/plantuml/.../objectdiagram/ClassDiagramFactory.java (registration)
 */

import {
  applyClassAttributes,
  classColorsOf,
  classStereotypeOf,
  colorAccepted,
  refuseBadColor,
} from './class-entity-attributes.js';
import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import type { Classifier, MapRow, Relationship } from './ast.js';
import { MAP_POINT_SENTINEL } from './ast.js';
import type { ParseState } from './parser.js';
import { currentRefusedAt } from './class-parse-state.js';
import { refusedClassCommand } from './class-declaration-parser.js';
import { boundEntityOf, entityAt, leafAt, quarkAt, quarkFor } from './class-ensure-classifier.js';
import { idOfQuark, recordIdOf } from './class-parse-entities.js';
import { addClassLink, newMapLink } from './class-link-entities.js';
import type { Entity } from '../../core/abel/Entity.js';

// ---------------------------------------------------------------------------
// Header grammar (CommandCreateMap.getRegexConcat())
// ---------------------------------------------------------------------------

/**
 * Upstream NAME = `(?:[%g]([^%g]+)[%g][%s]+as[%s]+)?([%pLN_.]+)` — UNLIKE
 * `object`'s four-alternative `nameAndCode()` (class-object-commands.ts),
 * this is only the quoted-display-then-`as`-code order; there is no
 * code-as-quoted-display reverse form and no bare-quoted-code-only form.
 * `[%pLN_.]+` (Unicode letter/digit/underscore/dot) is approximated as
 * `[\w.]+`, mirroring CLASS_ID's own ASCII-`\w` approximation
 * (class-relationship-parser.ts) rather than requiring the regex `u` flag.
 * Capture groups: 1 DISPLAY (optional), 2 CODE (mandatory).
 */
const NAME = '(?:"([^"]*)"\\s+as\\s+)?([\\w.]+)';

/** `StereotypePattern.optional("STEREO")` — `<< stereotype >>`. Duplicated
 *  from class-object-commands.ts (not imported — that file's write-set is
 *  outside this task's, and both already duplicate this fragment from
 *  class-declaration-parser.ts's `COLOR_RE`-adjacent grammar). Lazy `.+?`
 *  so stacked stereotypes capture as one blob via backtracking — see the
 *  object fragment's doc (fafozi-27-reja300). */
const STEREO = '(?:\\s*<<(.+?)>>)?';

/** `UrlBuilder.OPTIONAL` — matched and discarded, like the object opener's
 *  URL group (`Classifier` has no `url` field). */
const URL = '(?:\\s*\\[\\[[^\\]]*\\]\\])?';

/**
 * `ColorParser.simpleColor(ColorType.BACK)` — the SAME `COLORS_REGEXP`
 * grammar (PART2 multi-attribute form, or a bare `#colorname`) as
 * class-object-commands.ts's `COLOR` / class-declaration-parser.ts's
 * `COLOR_RE`. Duplicated rather than imported for the same reason as STEREO.
 * @see ~/git/plantuml/.../klimt/color/ColorParser.java:43-46,70-71
 */
const COLOR =
  '(#(?:\\w+[-\\\\|/]?\\w+;)?(?:(?:text|back|header|line|line\\.dashed|' +
  'line\\.dotted|line\\.bold|shadowing)(?::\\w+[-\\\\|/]?\\w+)?' +
  '(?:;|(?![\\w;:.])))+|#\\w+[-\\\\|/]?\\w+)?';

/**
 * Trailing `##[dotted|dashed|bold]?colorname?` line-color spec — a SEPARATE
 * optional grammar group from COLOR above, captured whole (raw) rather than
 * split into style/color sub-groups: this port has no rendering consumer for
 * a map's line color yet (T4), so there is nothing to gain from splitting it
 * the way class-declaration-parser.ts's `LINECOLOR_RE` does for the
 * class-declaration `color` field, which this reuses the SAME combined
 * "COLOR LINECOLOR" concat convention for (see {@link parseMapMatch}).
 * @see ~/git/plantuml/.../objectdiagram/command/CommandCreateMap.java:95
 */
const LINECOLOR = '(##(?:\\[(?:dotted|dashed|bold)\\])?\\w*)?';

/**
 * `map <name-and-code> [<<stereo>>] [[[url]]] [#color] [##linecolor] {` — the
 * trailing `{` is MANDATORY (upstream `RegexLeaf("\\{")` then
 * `RegexLeaf.end()`, no optional-brace alternative like `object` has).
 * Capture groups: 1-2 NAME, 3 STEREO, 4 COLOR, 5 LINECOLOR.
 */
export const MAP_MULTILINE_DECL_RE = new RegExp(
  '^map\\s+' + NAME + STEREO + URL + '\\s*' + COLOR + '\\s*' + LINECOLOR + '\\s*\\{\\s*$',
  'i',
);

/**
 * Bare `map Name` (NO trailing `{`) — upstream this form is NOT
 * CommandCreateMap (whose start regex mandates the brace) but a TYPE
 * alternative of CommandCreateClass itself (CommandCreateClass.java:87:
 * `...|dataclass|record|map`), routed through `LeafType.getLeafType` to an
 * empty MAP leaf. Implemented here as a sibling entry (tried AFTER the
 * multiline opener, so the `{` form always wins) instead of extending
 * DECL_KIND_RE: the classifier-declaration rule runs BEFORE MAP_COMMANDS in
 * the dispatch table, so teaching IT the `map` keyword would steal
 * `map X {` from the multiline opener and mis-parse map bodies as class
 * members. Observable ordering matches upstream (Multilines at
 * initCommandsList:117 before CommandCreateClass at :120).
 * Same capture groups as the multiline form.
 */
export const MAP_BARE_DECL_RE = new RegExp(
  '^map\\s+' + NAME + STEREO + URL + '\\s*' + COLOR + '\\s*' + LINECOLOR + '\\s*$',
  'i',
);

interface Command {
  pattern: RegExp;
  execute(state: ParseState, match: RegExpExecArray): void;
}

interface MapMatch {
  rawCode: string;
  rawDisplay: string | undefined;
  stereotype: string | undefined;
  color: string | undefined;
}

/**
 * Pull id/display/stereotype/color out of a matched {@link
 * MAP_MULTILINE_DECL_RE} line. `color` combines the COLOR and LINECOLOR
 * groups with the same "COLOR LINECOLOR" space-joined convention
 * class-declaration-parser.ts's `extractDecorations` uses when both a
 * `#color` and a `##linecolor` are present on one declaration.
 */
function parseMapMatch(match: RegExpExecArray): MapMatch {
  const colorGroup = match[4];
  const lineColorGroup = match[5];
  const color =
    colorGroup !== undefined && lineColorGroup !== undefined
      ? `${colorGroup} ${lineColorGroup}`
      : (colorGroup ?? lineColorGroup);
  return {
    rawCode: match[2]!,
    rawDisplay: match[1],
    stereotype: match[3],
    color,
  };
}

/**
 * Open a `map Name { ... }` body (`CommandCreateMap#executeArg0` +
 * `executeNow`'s header handling).
 *
 * `quarkInContext(true, ...)` (`reuseExistingChild=true`, matching
 * `object`'s declaration site — see class-object-commands.ts's
 * `applyObjectDecl` doc) resolves the quark; `quark.getData() != null` (an
 * ALREADY-declared entity, of ANY kind, at that resolved id — matching
 * upstream's Entity-level check, not a map-only one) then fails the whole
 * command ("Map already exists" — `executeArg0` returns null, `executeNow`
 * errors before ever reading a body line). The block is one trace in the jar, so
 * the refusal waits for the `}`: {@link ParseState.pendingBodyRefusal}.
 */
function applyMapOpen(state: ParseState, match: RegExpExecArray): void {
  const { rawCode, rawDisplay, stereotype, color } = parseMapMatch(match);

  const quark = quarkAt(state, rawCode, true); // `CommandCreateMap.java:207`, the throwing lookup
  if (quark.getData() !== undefined) {
    // `CommandCreateMap.java:165-166`: `error("Map already exists: " + line0.get("NAME", 1))`, the id as written.
    state.pendingBodyRefusal = { message: `Map already exists: ${rawCode}` };
    return;
  }

  const classifier = leafAt(state, quark, rawCode, { kind: 'map', display: rawDisplay });
  if (stereotype !== undefined) classifier.stereotype = stereotype;
  if (color !== undefined) classifier.color = color;
  // cmc T6: `executeArg0`'s stereotype and colours on the entity (`CommandCreateMap.java:172-189`).
  if (!applyMapAttributes(boundEntityOf(classifier), stereotype, color)) return refuseBadColor(state, true);
  state.pendingBodyId = classifier.id;
}

/** The map's stereotype, then `setColors`; false when a colour is unknown. @see CommandCreateMap.java:172-189 */
function applyMapAttributes(entity: Entity, stereotype: string | undefined, color: string | undefined): boolean {
  if (stereotype !== undefined) entity.setStereotype(classStereotypeOf(`<<${stereotype}>>`));
  return colorAccepted(() => entity.setColors(classColorsOf(color)));
}

/**
 * Bare `map Name` declaration: `CommandCreateClass` with TYPE `map` (`CommandCreateClass.java:96`), an empty MAP leaf.
 * A duplicate name follows that command, not `CommandCreateMap`'s "already exists": the quark resolves without reusing
 * a unique child elsewhere (`quarkInContextSafe(false, idShort)`, `:193-195`), an existing entity must pass `muteToType`
 * ("Bad name", `:204-205`), then the hierarchy check (`:208-210`), `setLastEntity` and the visibility modifier
 * (`:212-213`) run before the stereotype and colours (`:214-246`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:186-262
 */
function applyBareMapDecl(state: ParseState, match: RegExpExecArray): void {
  const { rawCode, rawDisplay, stereotype, color } = parseMapMatch(match);
  const quark = quarkFor(state, rawCode, false);
  if (quark === undefined) return;
  const existing = quark.getData();
  const classifier = leafAt(state, quark, rawCode, { kind: 'map', display: rawDisplay });
  const entity = entityAt(quark);
  const decl = { id: rawCode, kind: 'map', opensBody: false } as const;
  if (refusedClassCommand(state, decl, { classifier, entity, existing })) return;
  if (stereotype !== undefined) classifier.stereotype = stereotype;
  if (color !== undefined) classifier.color = color;
  const written = { stereotype: stereotype === undefined ? undefined : `<<${stereotype}>>`, color, isStatic: false };
  if (!applyClassAttributes(state.diagram, entity, written)) refuseBadColor(state, false);
}

// ---------------------------------------------------------------------------
// Body line parsing (BodierMap.addFieldOrMethod + CommandCreateMap#executeNow)
// ---------------------------------------------------------------------------

/**
 * `BodierMap.p` — `(\*-+_?\>)`: the linked-entry arrow token. Upstream's
 * `getLinkedEntry` runs this same pattern independently for BOTH the row
 * decision (`addFieldOrMethod`) and the link decision (`executeNow`'s own
 * separate `getLinkedEntry(line)` call) — replicated here as one shared
 * regex rather than two copies, since both call sites need the exact same
 * match (`m.index`/`m[0]`), not just a boolean.
 */
const LINKED_ENTRY_RE = /(\*-+_?>)/;

/** `CommandCreateMap.java` `executeNow`, on a line `addFieldOrMethod` refuses. */
const MAP_DEFINITION_ERROR = 'Map definition should contains key => value';
/** `CommandCreateMap.java` `executeNow`, on a destination with no entity. */
const NO_SUCH_ENTITY_ERROR = 'No such entity';
/** `BodierJSon#addFieldOrMethod` throws (`BodierJSon.java:95`). */
const JSON_ADD_FIELD_ERROR = 'UnsupportedOperationException';

/**
 * Compute the `MapRow` a body line contributes, mirroring
 * `BodierMap#addFieldOrMethod`'s two-branch `ok` decision: `=>` is checked
 * FIRST (a line containing both `=>` and a linked-entry token still takes
 * this branch — see {@link computeMapLink}'s doc for how the two diverge
 * on `key`), then the linked-entry pattern (row value =
 * {@link MAP_POINT_SENTINEL}, upstream's own `map.put(..., "\0")` at
 * `BodierMap.java:79`; the port `MapRow.linkedCode` is filled in by the
 * caller once the link resolves).
 * Returns `null` for neither form: {@link MAP_DEFINITION_ERROR}.
 */
function computeMapRow(line: string): MapRow | null {
  const eqIdx = line.indexOf('=>');
  if (eqIdx !== -1) {
    return { key: line.slice(0, eqIdx).trim(), value: line.slice(eqIdx + 2).trim() };
  }
  const linked = LINKED_ENTRY_RE.exec(line);
  if (linked !== null) {
    return { key: line.slice(0, linked.index).trim(), value: MAP_POINT_SENTINEL };
  }
  return null;
}

interface MapLink {
  key: string;
  dest: string;
  length: number;
}

/**
 * Compute the link a body line contributes, mirroring `executeNow`'s
 * INDEPENDENT `getLinkedEntry(line)` check — this runs regardless of which
 * branch {@link computeMapRow} took. `key` here is `line.substring(0, x)`
 * where `x = line.indexOf(linkStr)` on the WHOLE line: for a line with both
 * `=>` and a later `*->`, this `key` therefore includes the `key => value`
 * text up to the arrow token — a DIFFERENT (longer) string than the row's
 * own `key` from the `=>` branch. Replicated faithfully, not normalized —
 * this is upstream's actual (if surprising) behavior, not a bug to fix
 * silently (see this project's porting-discipline rule against inline
 * upstream-bug fixes).
 *
 * `length = linkStr.length - 2` (`*->` → 1, `*-->` → 2, …) drives the dot
 * `minlen` the same way `Relationship.length` does for an ordinary arrow
 * (class-relationship-parser.ts's `arrowLength`).
 */
function computeMapLink(line: string): MapLink | null {
  const linked = LINKED_ENTRY_RE.exec(line);
  if (linked === null) return null;
  const linkStr = linked[0];
  const x = line.indexOf(linkStr);
  return {
    key: line.slice(0, x).trim(),
    dest: line.slice(x + linkStr.length).trim(),
    length: linkStr.length - 2,
  };
}

/**
 * Apply one `map { ... }` body line (parser.ts#handlePendingBodyLine, routed
 * here when the pending classifier's `kind` is `'map'`). Blank lines are
 * dropped (upstream: `lines.trim().removeEmptyLines()` runs on the WHOLE
 * block before `executeNow` iterates it) — an empty trimmed line matches
 * neither {@link computeMapRow} branch, so it is dropped by the same path as
 * any other unparseable line, with no special-case needed.
 *
 * A row and a link are computed independently (matching `executeNow`'s two
 * separate checks), but a link can only exist when {@link LINKED_ENTRY_RE}
 * matched — which is exactly one of {@link computeMapRow}'s two non-null
 * branches — so `row` is never `null` when `link` is non-null; no extra
 * guard is needed to replicate upstream's `ok` gate (it is structurally the
 * same condition here).
 *
 * A line that is no row, and a link whose dest does not exist, refuse the
 * whole block as `executeNow` does (`error("Map definition should contains key
 * => value")`, `error("No such entity " + ident2.getName())`). The error lands
 * on the block's `}`, which {@link ParseState.pendingBodyRefusal} carries.
 */
export function applyMapBodyLine(state: ParseState, classifier: Classifier, rawLine: string): void {
  const line = rawLine.trim();
  const row = computeMapRow(line);
  if (row === null) {
    state.pendingBodyRefusal = { message: MAP_DEFINITION_ERROR };
    return;
  }
  // `addFieldOrMethod` runs before the link is read, but a refusal keeps nothing, so the order cannot show.
  classifier.entity?.getBodier().addFieldOrMethod(line);
  const link = computeMapLink(line);
  if (link !== null && !linkMapRow(state, classifier, row, link)) return;
  putMapRow((classifier.rows ??= []), row);
}

/**
 * `CommandCreateMap#executeNow`'s linked row: the dest must exist, else the block refuses with
 * `error("No such entity " + ident2.getName())` (carried to the `}` by {@link ParseState.pendingBodyRefusal}, false
 * here); then the row names the dest and the core link is built. Split out of {@link applyMapBodyLine} for its caps.
 */
function linkMapRow(
  state: ParseState,
  classifier: Classifier,
  row: NonNullable<ReturnType<typeof computeMapRow>>,
  link: NonNullable<ReturnType<typeof computeMapLink>>,
): boolean {
  const dest = state.diagram.quarkInContextSafe(true, link.dest);
  const entity2 = dest.isFail() ? undefined : dest.get().getData();
  if (entity2 === undefined) {
    const name = dest.isFail() ? link.dest : dest.get().getName();
    state.pendingBodyRefusal = { message: `${NO_SUCH_ENTITY_ERROR} ${name}` };
    return false;
  }
  const destId = recordIdOf(state.diagram, entity2) ?? idOfQuark(entity2.getQuark());
  row.linkedCode = destId;
  const rel: Relationship = {
    from: classifier.id,
    to: destId,
    // LinkType(LinkDecor.ARROW, LinkDecor.NONE) — verified (via
    // CommandLinkClass#getLinkType/executeArg) to be EXACTLY the LinkType
    // a plain `entity1 -> entity2` relationship line produces: LinkType's
    // decor1 field holds the decor found near ENT2 (the arrow's target
    // head), decor2 holds the decor found near ENT1 (the source) — see
    // `getLinkType`'s `new LinkType(decors2, decors1)` swap. So this
    // reuses the same type/decor pair `resolveArrow('->')` /
    // `parseArrowDecors('->', false)` compute for a bare `->` token:
    // association, source undecorated, target open-arrowhead.
    type: 'association',
    sourceDecor: 'none',
    targetDecor: 'open',
    fromPort: link.key,
    length: link.length,
  };
  // `CommandCreateMap#executeNow` runs `new Link(...)` inside its row loop and `Link.java:135` takes the uid from
  // the counter `Entity.java:171` shares, so the link numbers before the next statement's entity. A block command
  // runs at `}`, and no other statement can interleave a map's body, so stamping per line gives the same order.
  const mapLink = newMapLink(state.diagram, boundEntityOf(classifier), entity2, link.key, link.length);
  if (addClassLink(state.diagram, rel, mapLink, false)) state.ast.relationships.push(rel);
  return true;
}

/**
 * `CommandAddMethod#executeArg`'s `entity.getBodier().addFieldOrMethod(field)` on a `BodierMap` or `BodierJSon`. A map
 * takes the row and ignores a line that is none (`BodierMap.java:72-84` answers false, unread here; and a linked row
 * draws no link, which only `CommandCreateMap` builds). A json throws `UnsupportedOperationException`
 * (`BodierJSon.java:95`), the jar's crash page; ours is an error page at the same line.
 */
export function applyMemberToMapOrJson(state: ParseState, classifier: Classifier, member: string): boolean {
  // A crash ends the attempt outright, where a refusal lets the state factory claim the block next.
  if (classifier.kind === 'json')
    throw new DiagramRefusal(JSON_ADD_FIELD_ERROR, currentRefusedAt(state, 'execution'), 'class');
  if (classifier.kind !== 'map') return false;
  const row = computeMapRow(member.trim());
  if (row !== null) putMapRow((classifier.rows ??= []), row);
  return true;
}

/**
 * `BodierMap`'s backing store is a `Map<String, String>` — a
 * `LinkedHashMap` (`cucadiagram/BodierMap.java:55`) reached only through
 * `map.put(...)` (`:74` for the `=>` branch, `:79` for the linked-entry
 * one). So a repeated key does NOT add a second entry: it keeps its
 * original insertion position and takes the LAST value written. The port's
 * `rows[]` is an array, so that has to be replicated explicitly.
 *
 * Jar: satuco-50-vusa163's `CCC C` declares `=> uuuu` then `=> yyyy` (both
 * keyed `""`) and draws ONE row, showing `yyyy`.
 */
function putMapRow(rows: MapRow[], row: MapRow): void {
  const existing = rows.findIndex((r) => r.key === row.key);
  if (existing === -1) {
    rows.push(row);
    return;
  }
  rows[existing] = { ...row, key: rows[existing]!.key };
}

/**
 * Map commands, spread into `COMMANDS` (class-commands.ts) immediately after
 * `OBJECT_COMMANDS` — mirrors upstream `ClassDiagramFactory.initCommandsList`'s
 * registration order: `CommandCreateEntityObjectMultilines`(116) then
 * `CommandCreateMap`(117). The two openers never collide (`map` always
 * requires a trailing `{`; `object`'s multiline form does too, and both
 * require their own literal keyword first), so exact interleaving with
 * `OBJECT_COMMANDS`'s own two entries does not matter functionally — this is
 * placed as one array (not spliced between object's multiline/single-line
 * entries) to keep the class-commands.ts edit a single-line insertion.
 */
export const MAP_COMMANDS: readonly Command[] = [
  { pattern: MAP_MULTILINE_DECL_RE, execute: applyMapOpen },
  // Bare form second — the `{` opener above must win for `map X {`.
  { pattern: MAP_BARE_DECL_RE, execute: applyBareMapDecl },
];
