/**
 * Interface lollipop shorthand: `Name ()-- Existing` / `Existing --() Name`.
 *
 * This is upstream `CommandLinkLollipop` — a command DISTINCT from both:
 *  - the general relationship arrow's single `(`/`)` decor glyph
 *    (class-relationship-parser.ts, `CommandLinkClass` — decorates an edge
 *    between two ALREADY-DECLARED classifiers, no new entity created), and
 *  - the standalone `() "name"` declaration (class-command-containers.ts rule 5b'',
 *    `CommandCreateElementParenthesis` — `shape=plaintext`, no link).
 *
 * `CommandLinkLollipop` both creates a brand-new small-circle leaf (the
 * lollipop) AND links it to an entity that must already exist. Since cmc T5 both go through `ClassDiagram`: the
 * leaf is a `LOLLIPOP_FULL`/`LOLLIPOP_HALF` entity and the link a core `Link` (D6 binds their records). Split into its
 * own module (mirrors class-assoc-entities.ts's precedent for a similarly
 * classifier-synthesising relationship shorthand) to keep both
 * class-commands.ts and class-relationship-parser.ts under the repo's
 * 500-line-per-file cap.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkLollipop.java:176-275
 */

import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { LinkDecor } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import { parentOf } from './ClassDiagram.js';
import { trin } from '../../core/string-utils-trim.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../core/url/Url.js';
import type { Classifier, Relationship } from './ast.js';
import { newClassifierRecord, recordIdOf, tickOf } from './class-parse-entities.js';
import type { ParseState } from './class-parse-state.js';
import { addLinkKept, keepRelationship, NO_CLASS } from './class-link-entities.js';
import { CLASS_ID, stripQuotes } from './class-relationship-parser.js';
import { boundEntityOf } from './class-ensure-classifier.js';

/** Fixed circle diameter (px, pre-/72 inch conversion) — matches upstream's
 *  `EntityImageLollipopInterface.SIZE = 10`; the node is never text-measured. */
export const LOLLIPOP_SIZE = 10;

/**
 * Fixed circle diameter (px, pre-/72 inch conversion) for an
 * association-class-couple "point" entity (`(A,B) .. C`) — matches
 * upstream's `EntityImageAssociationPoint.SIZE = 4`; the node is never
 * text-measured (G2 N8, `class-assoc-entities.ts`'s `kind: 'assoc-circle'`
 * classifiers). Lives alongside {@link LOLLIPOP_SIZE} (both are
 * fixed-diameter, non-text-measured dot-graph node sizes reused by
 * `class-dot-graph.ts`'s node-sizing AND `renderer.ts`'s draw radius) rather
 * than in `class-assoc-entities.ts` itself, to avoid a cycle: that module
 * already needs `class-dot-edges.ts#EDGE_DECORATION_MAP` for the couple's
 * class-link decor (G2 N8), and `class-dot-graph.ts` needs this constant.
 */
export const ASSOC_POINT_SIZE = 4;

// Regex groups (1-based; both endpoint alternatives are mutually exclusive —
// exactly one of groups 4/5 or 6/7 is defined per match):
//   1  HEADER weight (optional `@N.N` prefix)
//   2  ENT1 (identifier or "quoted")
//   3  FIRST_LABEL (quoted, spatially adjacent to ENT1)
//   4  LOL_THEN_ENT parens ("()"/"(("/"))")   5  LOL_THEN_ENT dashes
//   6  ENT_THEN_LOL dashes                     7  ENT_THEN_LOL parens
//   8  SECOND_LABEL (quoted, spatially adjacent to ENT2)
//   9  ENT2 (identifier or "quoted")
//   10 LABEL_LINK (free text after `:`)
// A trailing `<<stereotype>>` on either endpoint is accepted (matching the
// Java regex) but never consumed by executeArg upstream, so it is matched
// non-capturing and discarded here too.
export const LOLLIPOP_RE = new RegExp(
  String.raw`^(?:@([\d.]+)\s+)?` +
    String.raw`(${CLASS_ID})(?:\s*<<[^>]*>>)?` +
    String.raw`\s*(?:"([^"]+)")?` +
    String.raw`\s*(?:([()]\))([-=.]+)|([-=.]+)(\([()]))` +
    String.raw`\s*(?:"([^"]+)")?` +
    String.raw`\s*(${CLASS_ID})(?:\s*<<[^>]*>>)?` +
    String.raw`\s*(?::\s*(.+))?$`,
  'u',
);

/** `getType`: a doubled symbol (`((`, `))`) is a half circle, `()` a full one. @see CommandLinkLollipop.java:118-123 */
function getType(parens: string): LeafType {
  return parens.charAt(0) === parens.charAt(1) ? LeafType.LOLLIPOP_HALF : LeafType.LOLLIPOP_FULL;
}

interface LollipopMatch {
  isLolThenEnt: boolean;
  parens: string;
  dashes: string;
  lollipopName: string;
  existingName: string;
}

/** Untangle which side (ENT1 or ENT2) is the new lollipop vs the existing
 *  entity, and pull out the parens/dashes symbol pieces for whichever
 *  alternative (LOL_THEN_ENT vs ENT_THEN_LOL) actually matched. */
function resolveMatch(m: RegExpExecArray): LollipopMatch {
  const isLolThenEnt = m[4] !== undefined;
  const ent1Raw = m[2]!;
  const ent2Raw = m[9]!;
  return {
    isLolThenEnt,
    parens: isLolThenEnt ? m[4]! : m[7]!,
    dashes: isLolThenEnt ? m[5]! : m[6]!,
    lollipopName: isLolThenEnt ? ent1Raw : ent2Raw,
    existingName: isLolThenEnt ? ent2Raw : ent1Raw,
  };
}

/** The link's quantifiers and label after `LABEL_LINK`'s quote split. */
interface LollipopLabels {
  readonly first?: string | undefined;
  readonly second?: string | undefined;
  readonly labelLink?: string | undefined;
}

const LABELS_BOTH = /^"([^"]+)"([^"]+)"([^"]+)"$/;
const LABELS_FIRST = /^"([^"]+)"([^"]+)$/;
const LABELS_SECOND = /^([^"]+)"([^"]+)"$/;

/** `trin(eventuallyRemoveStartingAndEndingDoubleQuote(trin(s)))`, the middle of a split label. */
function splitMiddle(s: string): string {
  return trin(eventuallyRemoveStartingAndEndingDoubleQuote(trin(s)));
}

/** A label with no `FIRST_LABEL`/`SECOND_LABEL` may carry them in quotes. @see CommandLinkLollipop.java:236-262 */
function splitLabelLink(labelLink: string): LollipopLabels | undefined {
  const m1 = LABELS_BOTH.exec(labelLink);
  if (m1 !== null) return { first: m1[1], labelLink: splitMiddle(m1[2]!), second: m1[3] };
  const m2 = LABELS_FIRST.exec(labelLink);
  if (m2 !== null) return { first: m2[1], labelLink: splitMiddle(m2[2]!) };
  const m3 = LABELS_SECOND.exec(labelLink);
  if (m3 !== null) return { labelLink: splitMiddle(m3[1]!), second: m3[2] };
  return undefined;
}

/** @see CommandLinkLollipop.java:228-265 */
function lollipopLabels(
  first: string | undefined,
  second: string | undefined,
  raw: string | undefined,
): LollipopLabels {
  if (raw === undefined) return { first, second };
  const split = first === undefined && second === undefined ? splitLabelLink(raw) : undefined;
  const labels = split ?? { first, second, labelLink: raw };
  return { ...labels, labelLink: eventuallyRemoveStartingAndEndingDoubleQuote(labels.labelLink ?? raw) };
}

/**
 * The lollipop leaf on `cleanId(existing) + suffix` (`:190-196`, `:206-212`) and its record: the synthetic id the
 * layout reads, the quark's name as the entity name (ccb D3), the leaf's tick, and the `lol` suffix's tick before it
 * as the record's phantom slot.
 */
function createLollipopLeaf(state: ParseState, idNewLong: Quark<Entity>, m: LollipopMatch): Classifier {
  const d = state.diagram;
  const type = getType(m.parens);
  const lollipop = d.reallyCreateLeaf(
    undefined,
    idNewLong,
    Display.getWithNewlines(d.getPragma(), m.lollipopName),
    type,
    undefined,
  );
  const record = newClassifierRecord(idNewLong, 'lollipop', stripQuotes(m.lollipopName));
  record.id = `__lol${d.countClassifiers('lollipop')}`;
  record.lollipopKind = type === LeafType.LOLLIPOP_HALF ? 'half' : 'full';
  record.creationIndex = tickOf(lollipop);
  record.phantomSlot = true;
  d.bindClassifier(lollipop, record);
  d.fileMember(parentOf(idNewLong), record.id);
  return record;
}

/**
 * The link `new Link(cl1, cl2, NONE/NONE, ...)` (`:217-270`): the queue, one longer for a horizontal third lollipop
 * on the same entity, the label and quantifiers, then `resetPragmaLabel` and `addLink` with the weight.
 */
function addLollipopLink(
  state: ParseState,
  ends: [Entity, Entity],
  normal: Entity,
  m: RegExpExecArray,
  queue: string,
): { readonly link: Link; readonly kept: boolean } {
  const d = state.diagram;
  let length = trin(queue).length;
  if (length === 1 && d.getNbOfHozizontalLollipop(normal) > 1) length++;
  const labels = lollipopLabels(m[3], m[8], m[10]);
  const linkArg = LinkArg.build(
    Display.getWithNewlines(d.getPragma(), labels.labelLink ?? null),
    length,
    d.getSkinParam().classAttributeIconSize() > 0,
  );
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE);
  const link = new Link(
    undefined,
    d,
    d.getSkinParam().getCurrentStyleBuilder(),
    ends[0],
    ends[1],
    type,
    linkArg.withQuantifier(labels.first, labels.second).withDistanceAngle(d.getLabeldistance(), d.getLabelangle()),
  );
  d.resetPragmaLabel();
  const kept = addLinkKept(d, link);
  if (m[1] !== undefined) link.setWeight(Number(m[1]));
  return { link, kept };
}

/** {@link executeLollipop}'s per-line outcome: no match, applied, or upstream's "No class X" execution error. */
export type LollipopOutcome = 'no-match' | 'ok' | { refusalMessage: string };

/**
 * One `Name ()-- Existing` / `Existing --() Name` line, as `CommandLinkLollipop#executeArg` runs it: the `lol` suffix
 * tick, the existing side's quark (`quarkInContext(true, cleanId(...))`, "No class X" when it holds no entity), the
 * lollipop leaf, then the link. The record keeps what layout reads: `from`/`to` are the ENT1/ENT2 record ids, the
 * dashed queue picks the `usage` type, and neither end is decorated.
 */
export function executeLollipop(state: ParseState, line: string): LollipopOutcome {
  const m = LOLLIPOP_RE.exec(line);
  if (m === null) return 'no-match';
  const d = state.diagram;
  const lol = resolveMatch(m);
  const suffix = d.getUniqueSequence('lol');
  const existingId = d.cleanId(lol.existingName) ?? lol.existingName;
  const quark = d.quarkInContext(true, existingId);
  const normal = quark.getData();
  if (normal === undefined) return { refusalMessage: NO_CLASS + quark.getName() };
  const record = createLollipopLeaf(state, d.quarkInContext(true, existingId + suffix), lol);
  const lollipop = boundEntityOf(record);
  const ends: [Entity, Entity] = lol.isLolThenEnt ? [lollipop, normal] : [normal, lollipop];
  const { link, kept } = addLollipopLink(state, ends, normal, m, lol.dashes);
  const normalId = recordIdOf(d, normal) ?? quark.getName();
  const labels = lollipopLabels(m[3], m[8], m[10]);
  const rel: Relationship = {
    from: lol.isLolThenEnt ? record.id : normalId,
    to: lol.isLolThenEnt ? normalId : record.id,
    type: lol.dashes.includes('.') ? 'usage' : 'association',
    sourceDecor: 'none',
    targetDecor: 'none',
    length: link.getLength(),
    ...(labels.first !== undefined ? { fromMultiplicity: labels.first } : {}),
    ...(labels.second !== undefined ? { toMultiplicity: labels.second } : {}),
    ...(labels.labelLink !== undefined && labels.labelLink.trim() !== '' ? { label: labels.labelLink.trim() } : {}),
    ...(m[1] !== undefined ? { weight: Number(m[1]) } : {}),
    creationIndex: tickOf(link),
  };
  if (kept) keepRelationship(state, link, rel);
  return 'ok';
}
