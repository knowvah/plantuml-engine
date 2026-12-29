/**
 * Link grammar for the descriptive-diagram parser — a faithful port of
 * `CommandLinkElement.java` (`net.sourceforge.plantuml.descdiagram.command`),
 * `LinkDecor.java` (`net.sourceforge.plantuml.decoration`), and
 * `StringUtils.getQueueDirection` (`net.sourceforge.plantuml`). The label and quantifier texts are `Labels`'s
 * (`src/core/descdiagram/command/Labels.ts`), read once and shared by the record and the core link.
 *
 * Split out of parse-helpers.ts so both files stay under 500 lines.
 * `classifyEndpointShape`/`EndpointShape` were further split out to
 * `link-grammar-endpoints.ts` (same reason, re-exported here unchanged
 * for existing consumers); `EndpointPair`/`resolveEndpoints` stay behind
 * since they are otherwise plain inversion bookkeeping local to this
 * file's own link-assembly pipeline.
 *
 * Line shape (CommandLinkElement.getRegexConcat, after tokenizing):
 *   ENT1 [FIRST_LABEL] HEAD1 BODY1 [STYLE1] [DIRECTION] [INSIDE] [STYLE2]
 *   BODY2 HEAD2 [SECOND_LABEL] ENT2 [#color] [<<stereotype>>] [: label]
 */

import type { DescriptiveLink } from './ast.js';
import { extractLinkStereotype } from './parse-helpers.js';
import { Labels } from '../../core/descdiagram/command/Labels.js';

import { LINK_LINE_RE, type LinkGroups } from './link-grammar-regex.js';
export { LINK_LINE_RE };
import { classifyEndpointShape, type EndpointShape, type EndpointPair } from './link-grammar-endpoints.js';
export { classifyEndpointShape, type EndpointShape };

/**
 * `: ""` strips to an empty label (`Labels.java:102`), which is not null (`SvekEdge.java:281`): one
 * stripe whose no atoms become one space, measured and drawn (`StripeSimple.java:124-125`).
 */
const EMPTY_DISPLAY_LABEL = ' ';

// ---------------------------------------------------------------------------
// StringUtils.getQueueDirection — direction resolution
// ---------------------------------------------------------------------------

type LinkDirection = 'left' | 'right' | 'up' | 'down';

/**
 * StringUtils.getQueueDirection: explicit word substrings first, then
 * single-letter abbreviations, then a length-based default (a bare queue of
 * `-=.~` characters has no letters at all, so it always falls through here).
 */
function queueDirection(raw: string): LinkDirection {
  const s = raw.toLowerCase();
  if (s.includes('left')) return 'left';
  if (s.includes('right')) return 'right';
  if (s.includes('up')) return 'up';
  if (s.includes('down')) return 'down';
  if (s.includes('l')) return 'left';
  if (s.includes('r')) return 'right';
  if (s.includes('u')) return 'up';
  if (s.includes('d')) return 'down';
  return s.length === 1 ? 'right' : 'down';
}

/**
 * CommandLinkElement.executeArg: direction resolution + the length/inversion
 * pair it drives. `queue` (BODY1+BODY2) always feeds the queue-length
 * check; `length` is queue.length except LEFT/RIGHT collapse it to 1 (the
 * upstream `queue = "-"` override — minlen 0 on those edges).
 */
interface DirectionInfo {
  inverted: boolean;
  length: number;
}

function resolveDirectionInfo(g: LinkGroups): DirectionInfo {
  const queue = g.body1 + g.body2;
  const direction = queueDirection(g.direction ?? queue);
  const inverted = direction === 'left' || direction === 'up';
  const isHorizontal = direction === 'left' || direction === 'right';
  return { inverted, length: isHorizontal ? 1 : queue.length };
}

/** Inversion (LEFT/UP direction) swaps which raw ENT token is "from". */
function resolveEndpoints(g: LinkGroups, inverted: boolean): EndpointPair {
  return {
    from: classifyEndpointShape(inverted ? g.ent2 : g.ent1),
    to: classifyEndpointShape(inverted ? g.ent1 : g.ent2),
  };
}

interface QuantifierPair {
  first: string | undefined;
  second: string | undefined;
}

/** The quantifiers `Labels` settled on, in the drawn order: `Link#getInv` swaps them (`LinkArg.java#getInv`). */
function resolveQuantifiers(labels: Labels, inverted: boolean): QuantifierPair {
  const [written1, written2] = [labels.getFirstLabel(), labels.getSecondLabel()];
  return inverted ? { first: written2, second: written1 } : { first: written1, second: written2 };
}

/**
 * Upstream captures STEREOTYPE before the `: label` colon (LINK_LINE_RE's
 * `(?:<<[^>]+>>\s*)+` group, mirroring `CommandLinkElement.getRegexConcat`'s
 * `StereotypePattern.optional("STEREOTYPE")`); this codebase's existing
 * convention (see extractLinkStereotype call sites) also allows a stereotype
 * embedded after the colon (`: <<include>>` / `: text <<foo>>`). Prefer the
 * explicit pre-colon capture; fall back to extracting from the post-colon
 * label text otherwise.
 *
 * G1 I5e: these are NOT interchangeable render-wise, despite sharing one
 * `DescriptiveLink.stereotype` field. `CommandLinkElement.executeArg`
 * (java:331-333) unconditionally calls `link.setStereotype(...)` on the
 * PRE-colon capture, but that value feeds ONLY
 * `getDefaultStyleDefinition(stereotype)` (arrow style-selector resolution)
 * and `Link.isRemoved()`'s stereotype-removal match -- `Labels.java` (which
 * builds the link's real, drawn text) never reads the `STEREOTYPE` group at
 * all, so the pre-colon form is NEVER drawn as edge text upstream. The
 * POST-colon-embedded form (`extractLinkStereotype`, this port's own
 * convention layered onto `Labels.java`'s label text) IS the visible
 * `«tag»` guillemet case (jar-verified usecase/cevuji-49-bile305). This
 * port previously drew BOTH unconditionally (`SvekEdge.ts#drawLabels`),
 * misrendering the pre-colon/auto-create-endpoint case as if it were the
 * link's own visible label (`component/minulo-12-bare186` et al.) --
 * `stereotypeIsLinkLabel` (returned below, threaded through
 * `DescriptiveLink`) is the
 * discriminator that keeps drawing the post-colon case while suppressing
 * the pre-colon one.
 *
 * The pre-colon `stereotype` group captures the RAW bracketed run verbatim
 * -- strip to the FIRST tag's inner content, the SAME "first tag, whole run
 * consumed" convention already used for node declarations
 * (`extractNodeStereotype`, parse-helpers.ts:206-221). Bracket-free is the
 * required representation: upstream `Stereotype#getMultipleLabels()`
 * (stereo/Stereotype.java:123-133) strips the `<<>>` before comparison, and
 * `HideOrShow.isApplyableStereotype` (HideOrShow.java:88-97, `remove
 * <<pattern>>`) matches against that bracket-free label -- keeping the
 * brackets here would make every pre-colon-stereotyped link unmatchable by
 * `remove <<stereotype>>` (element-grammar.ts#removeMatchingLinks). Regex
 * is guaranteed to match: `g.stereotype` is only ever set from that same
 * capturing group.
 */
function resolveStereotypeAndLabel(
  g: LinkGroups,
  labelLink: string | undefined,
): {
  stereotype?: string;
  stereotypeRun?: string;
  label?: string;
  stereotypeIsLinkLabel: boolean;
} {
  if (g.stereotype !== undefined) {
    // Pre-colon form -- style-selector/`remove` input only, NEVER drawn as
    // edge text (see `DescriptiveLink.stereotypeIsLinkLabel`'s doc comment).
    const stereotype = /<<\s*(.+?)\s*>>/.exec(g.stereotype)![1]!;
    const label = labelLink?.trim();
    const stereotypeRun = g.stereotype.trim();
    return label !== undefined
      ? { stereotype, stereotypeRun, label: label || EMPTY_DISPLAY_LABEL, stereotypeIsLinkLabel: false }
      : { stereotype, stereotypeRun, stereotypeIsLinkLabel: false };
  }
  // Post-colon-embedded form -- the ONE shape the jar draws as a visible
  // `«tag»` guillemet edge label (jar-verified usecase/cevuji-49-bile305).
  const extracted = extractLinkStereotype((labelLink ?? '').trim());
  const result: { stereotype?: string; label?: string; stereotypeIsLinkLabel: boolean } = {
    stereotypeIsLinkLabel: extracted.stereotype !== undefined,
  };
  if (extracted.stereotype !== undefined) result.stereotype = extracted.stereotype;
  if (extracted.label !== undefined) result.label = extracted.label;
  else if (labelLink !== undefined && labelLink.trim() === '') result.label = EMPTY_DISPLAY_LABEL;
  return result;
}

interface LinkBuildArgs {
  from: string;
  to: string;
  length: number;
  firstLabel: string | undefined;
  secondLabel: string | undefined;
  stereotype: string | undefined;
  stereotypeIsLinkLabel: boolean;
  label: string | undefined;
}

function buildLinkFromArgs(a: LinkBuildArgs): DescriptiveLink {
  const link: DescriptiveLink = {
    from: a.from,
    to: a.to,
    length: a.length,
  };
  if (a.firstLabel !== undefined) link.firstLabel = a.firstLabel;
  if (a.secondLabel !== undefined) link.secondLabel = a.secondLabel;
  if (a.stereotype !== undefined) link.stereotype = a.stereotype;
  if (a.stereotypeIsLinkLabel) link.stereotypeIsLinkLabel = true;
  if (a.label !== undefined) link.label = a.label;
  return link;
}

export interface ParsedLink {
  from: EndpointShape;
  to: EndpointShape;
  link: DescriptiveLink;
  /** `new Labels(arg)` over the line's groups, in written order (`CommandLinkElement.java:330`). */
  labels: Labels;
  /**
   * A left or up direction: `from`/`to` of the record are already swapped. The command table creates the endpoints in
   * written order first (`CommandLinkElement.java:317-318`), and core `Link#getInv` then builds the inverted link
   * (and burns its uid) itself (`link-entities.ts#newLink`).
   */
  inverted: boolean;
}

/**
 * CommandLinkElement.executeArg — assemble a DescriptiveLink (plus endpoint
 * shape info for auto-create) from a {@link LINK_LINE_RE} match's named
 * groups. `groups` is always defined at the call site: LINK_LINE_RE always
 * carries named capture groups, so `RegExpExecArray.groups` is never
 * undefined when the pattern matches (TS's built-in typing just can't
 * express that).
 */
export function parseLinkLine(groups: Record<string, string>): ParsedLink {
  const g = groups as unknown as LinkGroups;
  const labels = new Labels(g);
  const { inverted, length } = resolveDirectionInfo(g);
  const { from, to } = resolveEndpoints(g, inverted);
  const quantifiers = resolveQuantifiers(labels, inverted);
  const { stereotype, stereotypeRun, label, stereotypeIsLinkLabel } = resolveStereotypeAndLabel(
    g,
    labels.getLabelLink(),
  );
  const link = buildLinkFromArgs({
    from: from.id,
    to: to.id,
    length,
    firstLabel: quantifiers.first,
    secondLabel: quantifiers.second,
    stereotype,
    stereotypeIsLinkLabel,
    label,
  });
  if (stereotypeRun !== undefined) link.stereotypeRun = stereotypeRun;
  return { from, to, link, labels, inverted };
}
