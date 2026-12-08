/**
 * ssd T9: the ssq D4 extension on a flat state line. A caller's `RenderOptions.theme` keeps its reach where the
 * document leaves the arrow style at its default (`core/style-caller-theme.ts`), as state's own line drawing honoured
 * it before core `SvekEdge` drew the line: the line and head colours, the stroke and the label font come from the
 * transition's caller-tier look (`state-arrow-style.ts#stateArrowLookOf`). Without a caller theme every input is
 * core's, unchanged: jar-identical.
 *
 * The link's own colour and stroke still win (`SvekEdge.java:884-905`); the label is rebuilt in the look's font with
 * core's builders (`svek-edge-texts.ts`), and the DOT table keeps the size the pass measured.
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Link } from '../../core/abel/Link.js';
import type { ArrowLabelFont } from '../../core/arrow-label-font.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { hasCallerTheme } from '../../core/style-caller-theme.js';
import { PAINT_NONE } from '../../core/svg.js';
import type { SvekEdgeInput } from '../../core/svek/SvekEdge.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { buildLabelOnly, mergedLabelText, type EdgeTextContext } from '../../core/svek/svek-edge-texts.js';
import type { Theme } from '../../core/theme.js';
import type { StateDiagramAST } from './ast.js';
import { arrowLookField, type StateArrowLook } from './state-arrow-style.js';

/** `ArrowLabelFont` as the `FontConfiguration` core's label builders take. */
function fontConfigOf(font: ArrowLabelFont): FontConfiguration {
  const styles = new Set<FontStyle>();
  if (font.weight === 'bold') styles.add(FontStyle.BOLD);
  if (font.style === 'italic') styles.add(FontStyle.ITALIC);
  return { family: font.family, size: font.size, color: font.color, styles };
}

/** The label block in the look's font: `labelOnly`, merged with the link's note. @see SvekEdge.java:279-326 */
function labelIn(input: SvekEdgeInput, link: Link, look: StateArrowLook, ctx: EdgeTextContext): Partial<SvekEdgeInput> {
  if (input.label?.block === undefined) return {};
  const labelOnly = buildLabelOnly(link, fontConfigOf(look.font), ctx);
  const block = link.getNote() === undefined ? labelOnly : mergedLabelText(link, labelOnly, ctx).text;
  return { label: { ...input.label, block } };
}

/** The colours and stroke of the look, under the link's own. @see SvekEdge.java:884-905 */
function paintIn(link: Link, look: StateArrowLook): Partial<SvekEdgeInput> {
  const own = link.getColors().getColor(ColorType.ARROW, ColorType.LINE) !== undefined;
  const linkType = link.getType();
  const stroke = link.getColors().getSpecificLineStroke();
  return {
    ...(own ? {} : { color: look.lineColor, headColor: look.headColor ?? PAINT_NONE }),
    ...(stroke === undefined && linkType.getStyle().isNormal() ? { stroke: linkType.getStroke3(look.stroke) } : {}),
  };
}

/** Each transition line's input under the caller tier; the inputs themselves without a caller theme. */
export function withCallerArrowLooks(
  inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>,
  ast: StateDiagramAST,
  theme: Theme,
  ctx: EdgeTextContext,
): ReadonlyMap<SvekEdgeLine, SvekEdgeInput> {
  if (!hasCallerTheme(theme)) return inputs;
  const transitions = new Map(ast.transitions.flatMap((t) => (t.link === undefined ? [] : [[t.link, t] as const])));
  const out = new Map<SvekEdgeLine, SvekEdgeInput>();
  for (const [line, input] of inputs) {
    const link = line.getLink();
    const t = transitions.get(link);
    const look = t === undefined ? undefined : arrowLookField(t, theme).arrowLook;
    out.set(
      line,
      look === undefined ? input : { ...input, ...paintIn(link, look), ...labelIn(input, link, look, ctx) },
    );
  }
  return out;
}
