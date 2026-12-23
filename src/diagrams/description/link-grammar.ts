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

import type { DescriptiveLink, DescriptiveLinkStyle } from './ast.js';
import { extractLinkStereotype } from './parse-helpers.js';
import { parseLinkColors } from './link-colors.js';
import { colorOrWhite } from '../../core/klimt/color/HColorSet.js';
import { Labels } from '../../core/descdiagram/command/Labels.js';

import { LINK_LINE_RE, TAIL_TO_HEAD_TOKEN, HEAD_TO_TAIL_TOKEN, type LinkGroups } from './link-grammar-regex.js';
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
 * pair it drives. `queue` (BODY1+BODY2) always feeds the style/queue-length
 * checks; `length` is queue.length except LEFT/RIGHT collapse it to 1 (the
 * upstream `queue = "-"` override — minlen 0 on those edges).
 */
interface DirectionInfo {
  inverted: boolean;
  length: number;
  queue: string;
}

function resolveDirectionInfo(g: LinkGroups): DirectionInfo {
  const queue = g.body1 + g.body2;
  const direction = queueDirection(g.direction ?? queue);
  const inverted = direction === 'left' || direction === 'up';
  const isHorizontal = direction === 'left' || direction === 'right';
  return { inverted, length: isHorizontal ? 1 : queue.length, queue };
}

// ---------------------------------------------------------------------------
// Decor → arrowHead classification (LinkDecor.ARROW / ARROW_TRIANGLE)
// ---------------------------------------------------------------------------

const ARROW_OPEN_TOKENS = new Set(['<', '<_', '>', '_>']);
const ARROW_FILLED_TOKENS = new Set(['<<', '>>']);

/**
 * Every other LinkDecor (diamond/crowfoot/circle/square/plus/…) renders as a
 * shape rather than an arrowhead; visual decor rendering is out of scope this
 * iteration, so they classify as 'none' (the raw token is preserved
 * separately on the link as tailDecor/headDecor).
 */
function decorArrowKind(token: string): 'open' | 'filled' | 'none' {
  if (token === '') return 'none';
  const t = token.toLowerCase();
  if (ARROW_FILLED_TOKENS.has(t)) return 'filled';
  if (ARROW_OPEN_TOKENS.has(t)) return 'open';
  return 'none';
}

/** The head-side decor wins when it maps to an arrow; otherwise fall back to
 *  the tail-side decor (e.g. plain `<--`: head2 is empty, head1 is ARROW). */
function resolveArrowHead(decors: { tail: string; head: string }): 'open' | 'filled' | 'none' {
  const head = decorArrowKind(decors.head);
  return head !== 'none' ? head : decorArrowKind(decors.tail);
}

// ---------------------------------------------------------------------------
// ARROW_STYLE1/2 bracket — hidden/norank flags + raw style string
// ---------------------------------------------------------------------------

interface StyleFlags {
  hidden: boolean;
  norank: boolean;
  single: boolean;
  rawStyle: string | undefined;
  /** Set only when a bracket `dashed`/`dotted`/`bold` keyword occurred --
   *  overrides the queue-char-derived style (see `DescriptiveLink.style`'s
   *  doc comment). */
  style?: DescriptiveLinkStyle;
  thickness?: number;
  color?: string;
}

/** `WithLinkType.applyOneStyle`'s recognized keywords (`decoration/
 *  WithLinkType.java:143-164`), case-insensitive -- everything else is a
 *  color token (grammar-guaranteed to carry a leading `#`, see
 *  `DescriptiveLink.colorOverride`'s doc comment). `plain`/`node`/`nonode`
 *  (`WithLinkType.java:155-161`) are matched (so they are never misclassified as a color) but otherwise
 *  produce no effect, mirroring upstream's own no-op branches. */
const STYLE_KEYWORDS = new Set(['dashed', 'dotted', 'bold', 'plain', 'hidden', 'norank', 'single', 'node', 'nonode']);
const THICKNESS_TOKEN_RE = /^thickness=(\d+)$/i;

/**
 * `WithLinkType.applyStyle`/`applyOneStyle` (`decoration/WithLinkType.java:
 * 126-166`): tokenize the raw bracket text by `;` (segments -- upstream's
 * per-segment color index `i`, only segment 0/the primary color is wired,
 * see `DescriptiveLink.colorOverride`'s doc comment) then by `,` within
 * each segment, and apply every token IN ORDER. `dashed`/`dotted`/`bold`
 * each construct a fresh `LinkStyle` upstream (`decoration/LinkType.java:
 * 115-129`), which is why they reset `thickness` to `undefined` here --
 * `goThickness` (`thickness=N`) does not touch the style category, only
 * the running thickness value. `single` is a link-ADD-time dedup flag
 * (see `DescriptiveLink.single` in ast.ts), not a render style.
 */
function parseArrowStyle(style1: string | undefined, style2: string | undefined): StyleFlags {
  const rawStyle = style1 ?? style2;
  const result: StyleFlags = { hidden: false, norank: false, single: false, rawStyle };
  if (rawStyle === undefined) return result;
  const segments = rawStyle.split(';');
  for (let segIdx = 0; segIdx < segments.length; segIdx++) {
    for (const rawToken of segments[segIdx]!.split(',')) {
      const token = rawToken.trim();
      if (token.length === 0) continue;
      const lower = token.toLowerCase();
      if (lower === 'dashed') {
        result.style = 'dashed';
        delete result.thickness;
      } else if (lower === 'dotted') {
        result.style = 'dotted';
        delete result.thickness;
      } else if (lower === 'bold') {
        result.style = 'bold';
        delete result.thickness;
      } else if (lower === 'hidden') {
        result.hidden = true;
      } else if (lower === 'norank') {
        result.norank = true;
      } else if (lower === 'single') {
        result.single = true;
      } else if (STYLE_KEYWORDS.has(lower)) {
        /* plain/node/nonode: upstream no-op */
      } else {
        const m = THICKNESS_TOKEN_RE.exec(lower);
        if (m !== null) {
          result.thickness = Number(m[1]);
        } else {
          // `HColorSet.instance().getColorOrWhite(s)` (`WithLinkType.java:161-163`): an
          // unparseable token is WHITE (ucol T3a). Then the grammar-mandatory leading `#`
          // (LINE_STYLE's `#\w+` alternative is the only way a non-keyword token reaches
          // this branch) is stripped, matching `renderer-entity.ts#parseColorOverride`.
          const resolved = colorOrWhite(token);
          const color = resolved.startsWith('#') ? resolved.slice(1) : resolved;
          // Only segment 0 is the primary colour; the later `;` segments are `Link#getSupplementaryColors`, which
          // core reads off the link (`WithLinkType.java:68-74`).
          if (segIdx === 0) result.color = color;
        }
      }
    }
  }
  // #lizard forgives — faithful port of `WithLinkType.applyOneStyle`
  // (`decoration/WithLinkType.java:137-166`): each `else if` branch here is
  // one upstream `if (s.equalsIgnoreCase(...))`/`startsWith("thickness=")`
  // case, in the same order, ending in the same color fallthrough. Splitting
  // this into a token->handler map would obscure the 1:1 correspondence the
  // rest of this file's `@see` comments rely on (code review 2026-09-21).
  return result;
}

/** Inversion (LEFT/UP direction) swaps which raw ENT token is "from". */
function resolveEndpoints(g: LinkGroups, inverted: boolean): EndpointPair {
  return {
    from: classifyEndpointShape(inverted ? g.ent2 : g.ent1),
    to: classifyEndpointShape(inverted ? g.ent1 : g.ent2),
  };
}

// ---------------------------------------------------------------------------
// Match → DescriptiveLink assembly (CommandLinkElement.executeArg)
// ---------------------------------------------------------------------------

interface DecorPair {
  tail: string;
  head: string;
}

/**
 * Inversion (LEFT/UP direction) swaps from/to and, symmetrically, which
 * decor sits at the tail vs the head — mirroring the raw token into the
 * new position's vocabulary (see `TAIL_TO_HEAD_TOKEN`/`HEAD_TO_TAIL_TOKEN`
 * above), not just relabeling the same string. A token with no mirror
 * entry (the two decors2-only HALF_ARROW tokens) passes through verbatim
 * — best-effort for that narrow, not-yet-diagnosed case; no worse than
 * before this fix.
 */
function resolveDecorPair(head1: string, head2: string, inverted: boolean): DecorPair {
  if (!inverted) return { tail: head1, head: head2 };
  return {
    tail: head2 === '' ? '' : (HEAD_TO_TAIL_TOKEN.get(head2) ?? head2),
    head: head1 === '' ? '' : (TAIL_TO_HEAD_TOKEN.get(head1) ?? head1),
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

/** LinkType queue check (getLinkType): '.' → dashed, '~' → dotted, '=' →
 *  bold, mutually exclusive in that order; matches upstream's `else if`. */
function linkStyleFromQueue(queue: string): DescriptiveLinkStyle {
  if (queue.includes('.')) return 'dashed';
  if (queue.includes('~')) return 'dotted';
  if (queue.includes('=')) return 'bold';
  return 'solid';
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
  style: DescriptiveLinkStyle;
  arrowHead: 'open' | 'filled' | 'none';
  length: number;
  firstLabel: string | undefined;
  secondLabel: string | undefined;
  tailDecor: string;
  headDecor: string;
  hidden: boolean;
  norank: boolean;
  single: boolean;
  rawStyle: string | undefined;
  thicknessOverride: number | undefined;
  colorOverride: string | undefined;
  textColor: string | undefined;
  stereotype: string | undefined;
  stereotypeIsLinkLabel: boolean;
  label: string | undefined;
}

function buildLinkFromArgs(a: LinkBuildArgs): DescriptiveLink {
  const link: DescriptiveLink = {
    from: a.from,
    to: a.to,
    style: a.style,
    arrowHead: a.arrowHead,
    length: a.length,
  };
  if (a.firstLabel !== undefined) link.firstLabel = a.firstLabel;
  if (a.secondLabel !== undefined) link.secondLabel = a.secondLabel;
  if (a.tailDecor !== '') link.tailDecor = a.tailDecor;
  if (a.headDecor !== '') link.headDecor = a.headDecor;
  if (a.hidden) link.hidden = true;
  if (a.norank) link.norank = true;
  if (a.single) link.single = true;
  if (a.rawStyle !== undefined) link.rawStyle = a.rawStyle;
  if (a.thicknessOverride !== undefined) link.thicknessOverride = a.thicknessOverride;
  if (a.colorOverride !== undefined) link.colorOverride = a.colorOverride;
  if (a.textColor !== undefined) link.textColor = a.textColor;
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
  const { inverted, length, queue } = resolveDirectionInfo(g);
  const { from, to } = resolveEndpoints(g, inverted);
  const decors = resolveDecorPair(g.head1 ?? '', g.head2 ?? '', inverted);
  const quantifiers = resolveQuantifiers(labels, inverted);
  const arrowHead = resolveArrowHead(decors);
  const arrowStyle = parseArrowStyle(g.style1, g.style2);
  const { hidden, norank, single, rawStyle, thickness, color } = arrowStyle;
  const { stereotype, stereotypeRun, label, stereotypeIsLinkLabel } = resolveStereotypeAndLabel(
    g,
    labels.getLabelLink(),
  );
  // The trailing `#color` (CommandLinkElement.java:329) is set BEFORE the bracket style (`:330`), which wins on LINE;
  // ARROW outranks LINE in `getColor(ARROW, LINE)` (SvekEdge.java:885); a `line.dashed` colour-style outranks the type.
  const trailing = parseLinkColors(g.color);
  const lineStyle = trailing.lineStyle;

  const link = buildLinkFromArgs({
    from: from.id,
    to: to.id,
    // A bracket dashed/dotted/bold keyword OVERRIDES the queue-char style --
    // upstream applies `applyStyle` strictly after `getLinkType`
    // (`CommandLinkElement.executeArg:301,330`).
    style: lineStyle ?? arrowStyle.style ?? linkStyleFromQueue(queue),
    arrowHead,
    length,
    firstLabel: quantifiers.first,
    secondLabel: quantifiers.second,
    tailDecor: decors.tail,
    headDecor: decors.head,
    hidden,
    norank,
    single,
    rawStyle,
    thicknessOverride: lineStyle === undefined ? thickness : undefined,
    colorOverride: trailing.arrow ?? color ?? trailing.line,
    textColor: trailing.text,
    stereotype,
    stereotypeIsLinkLabel,
    label,
  });
  if (stereotypeRun !== undefined) link.stereotypeRun = stereotypeRun;
  return { from, to, link, labels, inverted };
}
