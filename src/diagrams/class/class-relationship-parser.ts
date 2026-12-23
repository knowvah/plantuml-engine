/**
 * Relationship (arrow) line parsing for PlantUML class diagrams.
 *
 * Extracted from parser.ts (pure move, no behavior change) to keep
 * parser.ts under the repo's 500-line-per-file cap.
 */

import type { LabelGroups } from '../../core/descdiagram/command/Labels.js';
import type { Relationship } from './ast.js';
import { ARROW_DIR, ARROW_STYLE, resolveArrow, arrowLength, type ArrowInfo } from './class-arrow-grammar.js';
import { COLORS_REGEXP } from '../../core/klimt/color/ColorParser.js';
// CLASS_ID/stripQuotes/splitEndpointPort moved to
// class-relationship-id-grammar.ts (500-line cap split, T4 Mechanism C) --
// re-exported so every existing import site (class-lollipop.ts,
// class-note-entities.ts, class-note-target.ts, class-ensure-classifier.ts,
// class-command-containers.ts, class-container.ts) keeps working
// unchanged.
import {
  CLASS_ID,
  stripQuotes,
  splitEndpointPort,
  splitLinkEndpoint,
  type QuarkNames,
} from './class-relationship-id-grammar.js';
export { CLASS_ID, stripQuotes, splitEndpointPort };

// ---------------------------------------------------------------------------
// Relationship arrow parsing
// ---------------------------------------------------------------------------

/**
 * Recognised arrow tokens, longest-alternative-first within each prefix
 * family so the alternation naturally prefers the more specific token
 * (`<|--` over `<--`, `...>` over `..>` over `.>` over `..`, etc.).
 *
 * Regex groups produced by REL_RE:
 *   1: left identifier (may include `.ns` segments and a `::port` suffix)
 *   2: optional left qualifier (`[Qualifier]`)
 *   3: optional left multiplicity (quoted)
 *   4: optional left role (`/roleName`, FIRST_ROLE)
 *   5: the arrow token
 *   6: optional right multiplicity (quoted)
 *   7: optional right role (`/roleName`, SECOND_ROLE)
 *   8: optional right qualifier (`[Qualifier]`)
 *   9: right identifier
 *   10: optional `[[url]]` bracket (T5/M3 — the FULL bracket text)
 *   11: optional `<<stereotype>>` (B7/M8)
 *   12: optional label after ':'
 */
// Arrow BODY length is arbitrary in upstream PlantUML (any run of `-`
// or `.` characters — see CommandLinkClass's `ARROW_BODY` = `[-=.]+`);
// body length never changes the relationship TYPE, only decor chars do.
// resolveArrow() canonicalises any run down to a single body char rather
// than enumerating every body length.
//
// A body run may embed an optional orientation word (`-left-`, `*-right-`,
// `-down--`), mirroring upstream's ARROW_DIRECTION `left|right|up|down|le?|
// ri?|up?|do?`. It is matched non-capturing (so REL_RE group indices are
// unchanged), stripped by canonicalizeArrow, and recovered post-hoc to set the
// arrow length (LEFT/RIGHT force length 1 → minlen 0; CommandLinkClass:337).
// ARROW_DIR/ARROW_STYLE are imported from class-arrow-grammar.ts, which also
// hosts arrowLength/resolveArrow (same fragments, shared).
// T4 Mechanism B (unknown-bucket-routing-repair): the dash-only `DASH`
// fragment that used to live here was retired -- both crow's-foot-branch
// call sites now reuse `ARROW_BODY` below, see REL_ARROW's own doc comment.
// Inline style bracket (`-[thickness=5]->`, `<-[#green]->`), mirroring
// CommandLinkElement.LINE_STYLE — a comma-separated `#color`/`key=value` list.
// It is consumed here so the arrow still matches; the core link reads it off
// the arrow token (`class-link-type.ts#arrowStyleOf`, `Link#applyStyle`).
// Middle-circle marker (LinkDecor.CIRCLE_CONNECT's "0)"/"(0" plus the plain
// "0"/"(0)" forms), mirroring CommandLinkClass's INSIDE group
// `(0|\(0\)|\(0|0\))(?=[-=.~])` — sits between the two body runs (`-0)-`),
// longest-alternative-first so `0)` isn't shadowed by a bare `0`. This is a
// rendering-only middle marker (LinkType#withMiddleCircle*): it does not
// change relationship type/direction (getLinkType only reads ARROW_HEAD1/2),
// so it is matched and discarded rather than carried on Relationship — same
// posture as ARROW_STYLE.
const ARROW_INSIDE = String.raw`\(0\)|0\)|\(0|0`;
// Composed body: BODY1(1+) STYLE1? DIRECTION? INSIDE? STYLE2? BODY2(0+),
// mirroring CommandLinkClass's six body-adjacent regex groups in that exact
// order (ARROW_BODY1/ARROW_STYLE1/ARROW_DIRECTION/INSIDE/ARROW_STYLE2/
// ARROW_BODY2).
// Body charset is upstream's `[-=.]` (CommandLinkClass.java:133,138) — `=`
// is the bold-line body char, same length/type semantics as `-`.
const ARROW_BODY = String.raw`[-.=]+(?:${ARROW_STYLE})?(?:${ARROW_DIR})?(?:${ARROW_INSIDE})?(?:${ARROW_STYLE})?[-.=]*`;
// Independent head-glyph sets, longest-alternative-first within each shared
// prefix, mirroring LinkDecor.getRegexDecors1()/getRegexDecors2() — each
// decor is looked up independently of the other side (`resolveArrow` below),
// not enumerated as fixed head1+head2 combinations. `<_`/`_>` are the ARROOW
// underscore variants (LinkDecor.ARROW's second decor string); `)`/`(` are
// the lollipop provide/require glyphs (LinkDecor.PARENTHESIS); `x` is
// NOT_NAVIGABLE; `+` is PLUS; `<||`/`||>` is REDEFINES; `<|:`/`:|>` is
// DEFINEDBY; `^` is EXTENDS's second decor string (alongside `<|`/`|>`); `#`
// is SQUARE; `}o`/`o{` is CIRCLE_CROWFOOT. `o`/`x` are excluded here — see
// WORD_HEAD. T4 Mechanism B (unknown-bucket-routing-repair): bare `0` is
// CIRCLE (`decors1("0")`/`decors2("0")`, `LinkDecor.java:90`) — a plain
// digit, not a `\b`-wrapped word char like `o`/`x` (`buildRegexFromDecorKeys`
// only wraps keys that literally start/end with the LETTER "o"), so it needs
// no WORD_HEAD-style collision guard.
// T1d (cdd6): `<<` (LinkDecor.ARROW_TRIANGLE's decors1, `decoration/
// LinkDecor.java:87`: `ARROW_TRIANGLE(decors1("<<"), decors2(">>"), 10,
// true, 0.8)`) inserted before the bare `<` alternative -- JS alternation
// tries alternatives left-to-right (not longest-match), so `<<` MUST
// precede `<` or the second `<` is left dangling and the rest of the line
// fails to match (xuloxo-85-vibu502, c4/gikaju-64-bari602).
const HEAD1_SAFE = String.raw`(?:<\|\||<\|:|<\||<_|<<|<|\*|\+|\)|\^|#|\}o|0)?`;
const HEAD2_CHARS = String.raw`\|\|>|:\|>|\|>|_>|>>|>|\*|o\{|o|x|\+|\^|#|\(|0`;
const HEAD2 = String.raw`(?:${HEAD2_CHARS})?`;
const HEAD2_REQUIRED = String.raw`(?:${HEAD2_CHARS})`;
// `o` (AGGREGATION) and `x` (NOT_NAVIGABLE) are word characters, so a BARE
// use (no closing head, single-`.`-only body) is indistinguishable from the
// next segment of a dotted CLASS_ID: `class x.y.Z` would otherwise let "x."
// match as a degenerate arrow, stealing a genuine classifier declaration
// from the classifier-decl command (REL_DISPATCH_RE is checked first in
// COMMANDS — class-commands.ts). `.` is the default namespace separator so
// this is a real collision; `-` is not (CLASS_ID never contains a literal
// dash), so a single bare dash (`o-`) stays unrestricted. Requiring a
// non-empty HEAD2 *or* a body that is not exactly one `.` closes the
// collision without rejecting any real relationship shape (`o--`, `x--`,
// `o->`, `x-->`, `o.d.>`, … all still match).
const ARROW_BODY_SAFE_BARE = String.raw`(?:-[-.=]*|=[-.=]*|\.[-.=]+)(?:${ARROW_STYLE})?(?:${ARROW_DIR})?(?:${ARROW_STYLE})?[-.=]*`;
const WORD_HEAD = String.raw`(?:o|x)(?:${ARROW_BODY}${HEAD2_REQUIRED}|${ARROW_BODY_SAFE_BARE}${HEAD2})`;
const REL_ARROW =
  // Crow's-foot (ER cardinality) links — a run of |o}{ with at least one |/}/{
  // around the body (`|o--o|`, `||--||`, `}o--o{`, `}|--|{`, `}--`). Structurally
  // an association edge (resolveArrow's crow's-foot fallback).
  // T4 Mechanism B (unknown-bucket-routing-repair): the body between the
  // crow's-foot ends was `DASH` (dashes only); upstream's own
  // `ARROW_BODY1`/`ARROW_BODY2` (`CommandLinkClass.java:133,140`,
  // `[-=.]+`/`[-=.]*`) allow dots/equals here exactly as everywhere else in
  // the arrow grammar, and `ARROW_STYLE1` (a `[thickness=N]`-shaped bracket,
  // `:134`) sits INSIDE any decorated arrow, not just a bare one — swapped
  // for the already-general `ARROW_BODY` fragment, which already carries
  // both (dots/equals via its own `[-.=]+` charset, the style bracket via
  // `ARROW_STYLE`), rather than widening `DASH` itself (shared by every
  // OTHER arrow shape, D9 narrow-never-widen).
  String.raw`[|}{][o|}{]?${ARROW_BODY}(?:[o|}{]?[|}{])?|${ARROW_BODY}[o|}{]?[|}{]|` +
  // Decoration-plus-arrowhead combined forms (`o-->`, `*-->`, `<--o`, `<--*`,
  // an inline-styled `<|-[#FF0000,bold]-`, a direction word plus a triangle
  // AND an arrowhead (`<|-u->`), lollipop (`--(`, `)--`), …) all fall out of
  // this single composed `HEAD1? BODY HEAD2?` alternative — upstream's arrow
  // grammar composes independent heads rather than enumerating every
  // head1+head2 combination. `o`/`x` (word-char heads) go through WORD_HEAD
  // instead of the general HEAD1_SAFE alternative (see its comment).
  String.raw`${WORD_HEAD}|${HEAD1_SAFE}${ARROW_BODY}${HEAD2}`;
// Inline line-color block after the second endpoint (`A --> B #red;text:blue
// : label`), mirroring CommandLinkClass's `color().getRegex()` position (ENT2,
// then COLOR, then URL/STEREOTYPE, then the label) and ColorParser's grammar
// (`#word[-\|/]?word` or the `#word;attr:word;attr2:word2` multi-attribute
// form, ColorParser.java:43-45). D6 scope is DOT parity, not SVG rendering —
// matched and discarded like ARROW_STYLE, so a line carrying it no longer
// falls through REL_RE entirely (mission A2 iteration 12: `--> B #c;t:v :
// label` was silently dropping the whole relationship, not just the color).
// ucol T2b: upstream's `COLORS_REGEXP` itself (`ColorParser.java:43-46`, via `simpleColor(ColorType.LINE)` at
// `CommandLinkClass.java:160,173-175`). The former local grammar stopped at `#line`, so `#line:red` read `:red` as
// the link label.
const REL_COLOR = COLORS_REGEXP;
// FIRST_ROLE/SECOND_ROLE: a `/roleName` (bare or quoted) right after each
// quoted cardinality (CommandLinkClass.java:127,144). Plus the URL/stereotype
// tokens after ENT2 (UrlBuilder.OPTIONAL, StereotypePattern.optional) — like
// REL_COLOR, matched-and-discarded (D6: edge existence, not rendering).
const REL_ROLE = String.raw`(?:/([^\s]+|"[^"]*"))?`;
const REL_URL = String.raw`\[\[[^[\]]*\]\]`;
// `StereotypePattern.java:63`: `<<.+?>>`, so one group holds every label a link carries (`<<a>> <<b>>`, `<<<a>>>`).
const REL_STEREO = String.raw`<<.+?>>`;

/**
 * Optional leading `@<weight>` header (CommandLinkClass.java:111,
 * `HEADER = "@([\d.]+)"`, one space-run required after it) — a numeric DOT
 * edge weight (rank-assignment tie-breaker), `link.setWeight(...)` at
 * CommandLinkClass.java:381-383. Non-capturing here; `parseRelationshipWithArrow`
 * strips and parses it itself before running {@link REL_RE} against the
 * remainder, so it need not renumber every other capture group.
 */
const REL_HEADER_RE = /^@([\d.]+)\s+/;
const REL_HEADER = String.raw`(?:@[\d.]+\s+)?`;

// laep/T3b-4: both QUALIFIER brackets sit in `RegexConcat(spaceOneOrMore, "[", Q, "]",
// spaceOneOrMore)` (CommandLinkClass.java:120-126 and :145-151), so an unspaced
// `[..]` is no qualifier; the same shape is in the three twins below.
const REL_RE = new RegExp(
  String.raw`^(${CLASS_ID})` +
    String.raw`\s*(?:\s+\[([^[\]]+)\]\s+)?` +
    String.raw`\s*(?:"([^"]*)")?${REL_ROLE}` +
    String.raw`\s*(${REL_ARROW})` +
    String.raw`\s*(?:"([^"]*)")?${REL_ROLE}` +
    String.raw`\s*(?:\s+\[([^[\]]+)\]\s+)?` +
    String.raw`\s*(${CLASS_ID})` +
    String.raw`\s*(?:${REL_COLOR})?` +
    // B7/M8: the link's `<<stereo>>` is CAPTURED (it was `(?:...)`) -- it is a
    // style-class selector upstream, `CommandLinkClass.java:368-371` ->
    // `SvekEdge.java:817-822`. T5/M3: the `[[url]]` bracket is ALSO now
    // captured (the FULL bracket text) --
    // together these two insertions push the trailing label from m[10] to
    // m[12] (stereo m[11], url m[10]); REL_DISPATCH_RE below stays fully
    // non-capturing and is unaffected by either.
    String.raw`\s*(${REL_URL})?\s*(${REL_STEREO})?` +
    String.raw`\s*(?::\s*(.+))?$`,
  'u',
);

/**
 * S-4 (cdd2-T7, begico-70-guva302/xoxuni-96-fere626): `CommandLinkClass
 * .java:368`'s `link.setColors(color().getColor(arg, diagram.getSkinParam()
 * .getIHtmlColorSet()))` -- `color()` at `:173-174` is `ColorParser
 * .simpleColor(ColorType.LINE)`. REL_RE matches its trailing `REL_COLOR`
 * without capturing it; this private capturing TWIN of REL_RE's prefix,
 * stopping right after `REL_COLOR`, extracts the raw spec, so REL_RE's own
 * group numbering stays untouched.
 */
const REL_COLOR_CAPTURE_RE = new RegExp(
  String.raw`^(?:${CLASS_ID})` +
    String.raw`\s*(?:\s+\[[^[\]]+\]\s+)?` +
    String.raw`\s*(?:"[^"]*")?${REL_ROLE}` +
    String.raw`\s*(?:${REL_ARROW})` +
    String.raw`\s*(?:"[^"]*")?${REL_ROLE}` +
    String.raw`\s*(?:\s+\[[^[\]]+\]\s+)?` +
    String.raw`\s*(?:${CLASS_ID})` +
    // Named (not positional) capture -- REL_ROLE embeds its own capturing
    // group (used twice above), so a positional index here would be wrong
    // and silently drift if REL_ROLE's own shape ever changes.
    String.raw`\s*(?<color>${REL_COLOR})?`,
  'u',
);

/**
 * Non-capturing dispatch-only variant of REL_RE, used by the COMMANDS table
 * to decide whether a line is a relationship line before running the full
 * (capturing) parseRelationshipWithArrow.
 */
export const REL_DISPATCH_RE = new RegExp(
  String.raw`^${REL_HEADER}(?:${CLASS_ID})` +
    String.raw`\s*(?:\s+\[[^[\]]+\]\s+)?` +
    String.raw`\s*(?:"[^"]*")?${REL_ROLE}` +
    String.raw`\s*(?:${REL_ARROW})` +
    String.raw`\s*(?:"[^"]*")?${REL_ROLE}` +
    String.raw`\s*(?:\s+\[[^[\]]+\]\s+)?` +
    String.raw`\s*(?:${CLASS_ID})` +
    String.raw`\s*(?:${REL_COLOR})?` +
    String.raw`\s*(?:${REL_URL})?\s*(?:${REL_STEREO})?` +
    String.raw`(?:\s*:\s*.+)?$`,
  'u',
);

/** The line's groups as written, for the core link `CommandLinkClass#executeArg` builds (`:349-381`). */
export interface WrittenLinkArgs {
  /** `FIRST_LABEL`, `SECOND_LABEL`, `FIRST_ROLE`, `SECOND_ROLE` and `LABEL_LINK`, which `Labels` reads. */
  readonly labels: LabelGroups;
  readonly stereotype?: string | undefined;
  readonly url?: string | undefined;
  readonly color?: string | undefined;
}

/** One written end of the line: its id, its `::port` and its `[Qualifier]`. */
interface WrittenEnd {
  readonly id: string;
  readonly port?: string | undefined;
  readonly qualifier: string | undefined;
}

/** The record between the written ends, `from`/`to` in the arrowhead's order ({@link ArrowInfo.swapDirection}). */
function recordOf(first: WrittenEnd, second: WrittenEnd, arrow: string, info: ArrowInfo): Relationship {
  const [from, to] = info.swapDirection ? [second, first] : [first, second];
  const rel: Relationship = { from: from.id, to: to.id, type: info.type, length: arrowLength(arrow) };
  if (info.swapDirection) rel.swapDirection = true;
  if (from.port !== undefined) rel.fromPort = from.port;
  if (to.port !== undefined) rel.toPort = to.port;
  if (from.qualifier !== undefined) rel.fromQualifier = from.qualifier;
  if (to.qualifier !== undefined) rel.toQualifier = to.qualifier;
  return rel;
}

/**
 * A relationship line's record with the arrow token it matched, which `CommandLinkClass#executeArg` reads its
 * `LinkType`, direction and queue from (cmc T5, `class-link-type.ts`). `quarks` is the diagram the endpoints resolve
 * against (its namespace separator included); tests build a fresh one (`tests/helpers/class-relationship-line.ts`).
 */
export function parseRelationshipWithArrow(
  line: string,
  quarks: QuarkNames,
): { rel: Relationship; arrow: string; written: WrittenLinkArgs } | null {
  const header = REL_HEADER_RE.exec(line);
  const body = header !== null ? line.slice(header[0].length) : line;
  const m = REL_RE.exec(body);
  if (m === null) return null;

  const arrow = m[5]!;
  const info = resolveArrow(arrow);
  if (info === null) return null;
  const first = { ...splitLinkEndpoint(m[1]!, quarks), qualifier: m[2] };
  const second = { ...splitLinkEndpoint(m[9]!, quarks), qualifier: m[8] };
  const rel = recordOf(first, second, arrow, info);
  if (header !== null) rel.weight = Number(header[1]);
  const labels = { firstLabel: m[3], firstRole: m[4], secondLabel: m[6], secondRole: m[7], label: m[12] };
  const color = REL_COLOR_CAPTURE_RE.exec(body)?.groups?.color;
  return { rel, arrow, written: { labels, stereotype: m[11], url: m[10], color } };
}
