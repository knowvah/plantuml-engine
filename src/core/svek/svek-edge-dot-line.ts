/**
 * `SvekEdge#appendLine`: the `DotInputEdge` the seam takes for one line. The label table is the label (or, for a
 * link with a `LinkConstraint` and no label, the 10x10 constraint spot) grown by twice `labelShield`, halved in width
 * for a `HALF_*` note, `(int)` per `appendTable`; it is an `xlabel` under `splines=ortho` (or
 * `DotMode.NO_LEFT_RIGHT_AND_XLABEL`), a `label` otherwise. The tail and head tables are the quantifier, else the role.
 *
 * Port-only, by the seam (sdc D2): the decoration (`getSpecificDecorationSvek`) and the colours are not carried — the
 * graph sets `manualArrowheads` and the DOT-text view replays the colour sequence. `GraphvizVersion` is the modern
 * one (sdc survey convention 4): `ignoreHorizontalLinks` and `useXLabelInsteadOfLabel` are false, and `useRankSame`
 * is the constant false (`SkinParam.java:1195-1197`), so `minlen` is always written.
 *
 * Moved from `activity-legacy-dot.ts#dotEdgeOf` and `cheneer-dot.ts#dotEdgeOf` (sdc T5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:417-506
 */
import type { Link } from '../abel/Link.js';
import type { DotInputEdge } from '../graph-layout.types.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { EdgeTexts } from './svek-edge-texts.js';
import { labelPlainText } from './svek-edge-texts.js';

/** `CONSTRAINT_SPOT`: the label table of a link with a `LinkConstraint` and no label. @see SvekEdge.java:122 */
const CONSTRAINT_SPOT = { width: 10, height: 10 } as const;

type Attributes = NonNullable<DotInputEdge['attributes']>;

/** What `appendLine` reads of one constructed `SvekEdge`. */
export interface DotLineEdge {
  readonly id: string;
  readonly link: Link;
  readonly texts: Pick<
    EdgeTexts,
    | 'labelDim'
    | 'divideLabelWidthByTwo'
    | 'labelShield'
    | 'startTailText'
    | 'startTailRoleText'
    | 'endHeadText'
    | 'endHeadRoleText'
  >;
  /** `startUid.getFullString()` as the seam names it (`SvekEdgeLine#dotStartId`). @see SvekEdge.java:424 */
  readonly dotStartId: string;
  /** `endUid.getFullString()` as the seam names it (`SvekEdgeLine#dotEndId`). @see SvekEdge.java:426 */
  readonly dotEndId: string;
}

/** `hasNoteLabelText() ? labelText.calculateDimension : CONSTRAINT_SPOT`, grown and halved. @see SvekEdge.java:455-469, 508-513 */
function addLabel(attributes: Attributes, edge: DotLineEdge, xlabel: boolean): void {
  const { link, texts } = edge;
  if (texts.labelDim === undefined && link.getLinkConstraint() === undefined) return;

  const dimNote = texts.labelDim ?? CONSTRAINT_SPOT;
  const width = Math.trunc((dimNote.width + 2 * texts.labelShield) / (texts.divideLabelWidthByTwo ? 2 : 1));
  const height = Math.trunc(dimNote.height + 2 * texts.labelShield);
  const label = labelPlainText(link);
  if (xlabel) {
    attributes.xlabel = label;
    attributes.xlabelWidth = width;
    attributes.xlabelHeight = height;
  } else {
    attributes.label = label;
    attributes.labelWidth = width;
    attributes.labelHeight = height;
    attributes.labelBoxWidth = width;
    attributes.labelBoxHeight = height;
  }
}

/** `appendTable(sb, text.calculateDimension(stringBounder), ...)`: the `(int)` size of an end label. */
function dimOf(
  block: EdgeTexts['startTailText'] & object,
  stringBounder: StringBounder,
): { readonly width: number; readonly height: number } {
  const dim = block.calculateDimension(stringBounder);
  return { width: Math.trunc(dim.getWidth()), height: Math.trunc(dim.getHeight()) };
}

/** `taillabel` and `headlabel`: the quantifier, else the role. @see SvekEdge.java:472-495 */
function addEndLabels(attributes: Attributes, texts: DotLineEdge['texts'], stringBounder: StringBounder): void {
  const tail = texts.startTailText ?? texts.startTailRoleText;
  const head = texts.endHeadText ?? texts.endHeadRoleText;
  if (tail !== undefined) {
    const { width, height } = dimOf(tail, stringBounder);
    attributes.tailLabel = ' ';
    attributes.tailLabelWidth = width;
    attributes.tailLabelHeight = height;
  }
  if (head !== undefined) {
    const { width, height } = dimOf(head, stringBounder);
    attributes.headLabel = ' ';
    attributes.headLabelWidth = width;
    attributes.headLabelHeight = height;
  }
}

/**
 * The `DotInputEdge` of one line. `xlabel` is `dotSplines == ORTHO || dotMode == NO_LEFT_RIGHT_AND_XLABEL`.
 * @see SvekEdge.java:417-506
 */
export function appendLine(edge: DotLineEdge, xlabel: boolean, stringBounder: StringBounder): DotInputEdge {
  const { id, link, texts } = edge;
  const attributes: Attributes = { minLen: link.getLength() - 1 };
  addLabel(attributes, edge, xlabel);
  addEndLabels(attributes, texts, stringBounder);
  if (link.isInvis()) attributes.invis = true;

  if (!link.isConstraint() || link.hasTwoEntryPointsSameContainer()) attributes.constraint = false;

  const sametail = link.getSametail();
  if (sametail !== undefined) attributes.sametail = sametail;

  return {
    id,
    from: edge.dotStartId,
    to: edge.dotEndId,
    attributes,
    ...(link.isInverted() ? { inverted: true as const } : {}),
  };
}
