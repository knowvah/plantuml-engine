/**
 * state-label-style.ts — what `SvekEdge#drawU` reads before it builds a state link's label block
 * (stdd T2c): `getMessageTextAlignment` (`SvekEdge.java:376-381`), `skinParam.maxMessageSize()`
 * (`:291-294`) and `classAttributeIconSize()` for `LinkArg.build` (`CommandLinkStateCommon.java:202`);
 * then the block itself, `Display.getWithNewlines(...).create0(font, alignment, wrapWidth,
 * CreoleMode.SIMPLE_LINE)` (`:189`, `:299-300`), as the state creole block, and the reserved box its
 * dimension gives the DOT edge (`:504-507`).
 */
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import type { SpriteRegistry } from '../../core/sprite-registry.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT } from '../../core/skin/CucaSkinParam.js';
import { stateCreoleBlock, type StateStyledTextLine } from './state-sizing-creole.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import {
  edgeLabelEmbedAtom,
  edgeLabelEmbedDimension,
  stackEdgeLabelStripes,
  type EdgeLabelSegment,
} from '../../core/svek/edge-label-embed.js';

/**
 * stdd T2c: what `SvekEdge.java:287-300` reads before `create0`: `getMessageTextAlignment`
 * (`:376-381` -> `SkinParam.java:722-723`: `stateMessageAlignment`, else `defaultTextAlignment`, else
 * CENTER), `skinParam.maxMessageSize()` as the wrap width, and `classAttributeIconSize()` for
 * `LinkArg.build` (`:202`).
 */
export interface LabelStyle {
  readonly alignment: HorizontalAlignment;
  readonly maxWidth?: number;
  readonly classAttributeIconSize: number;
  /** The diagram's sprites: a `<$name>` atom in the label is an image (`SvekEdge.java:298-299`). */
  readonly sprites?: SpriteRegistry;
}

export function labelStyleOf(theme: Theme): LabelStyle {
  const alignment =
    theme.colors.graph.stateMessageAlignment ??
    theme.colors.elements?.['root']?.horizontalAlignment ??
    HorizontalAlignment.CENTER;
  return {
    alignment,
    ...(theme.maxMessageSize !== undefined ? { maxWidth: theme.maxMessageSize } : {}),
    classAttributeIconSize: theme.classAttributeIconSize ?? CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT,
    ...(theme.sprites !== undefined ? { sprites: theme.sprites } : {}),
  };
}

/**
 * ele T1b: one stripe of a label whose display holds a `{{ … }}` line, offset from the block's top-left. A text
 * line is one `StripeSimple`; an embed is one `EmbeddedDiagram` atom stripe (`CreoleParser.java:146-170`), drawn by
 * its `block`.
 */
export type StateLabelStripe =
  | { readonly kind: 'text'; readonly line: StateStyledTextLine; readonly dx: number; readonly dy: number }
  | {
      readonly kind: 'image';
      readonly block: TextBlock;
      readonly width: number;
      readonly height: number;
      readonly dx: number;
      readonly dy: number;
    };

/** The stacked block of a label with an embed (`SheetBlock1#initMap`, `SheetBlock1.java:115-171`). */
export interface StateLabelStripes {
  readonly width: number;
  readonly height: number;
  readonly items: readonly StateLabelStripe[];
}

type CreoleOptions = Parameters<typeof stateCreoleBlock>[3];

/** A stripe before `SheetBlock1#initMap` places it: its content and its own dimension. */
export type UnplacedStripe =
  | { readonly kind: 'text'; readonly line: StateStyledTextLine; readonly width: number; readonly height: number }
  | { readonly kind: 'image'; readonly block: TextBlock; readonly width: number; readonly height: number };

/** What a run of display lines needs to become stripes: the font, the measurer and the creole options. */
export interface StripeCreoleCtx {
  readonly font: FontSpec;
  readonly measurer: StringMeasurer;
  readonly creole: CreoleOptions;
}

/** `CreoleParser#createSheetSlow`'s stripes for `segments` (`CreoleParser.java:146-170`): each text line is one
 *  stripe of the state creole block; an embed is one atom stripe at the atom's own dimension. Shared by labels and
 *  notes (sne D2/D3). */
export function segmentStripes(segments: readonly EdgeLabelSegment[], ctx: StripeCreoleCtx): UnplacedStripe[] {
  return segments.flatMap((segment): UnplacedStripe[] => {
    if (segment.kind === 'text') {
      const lines = stateCreoleBlock(segment.lines, ctx.font, ctx.measurer, ctx.creole).lines;
      return lines.map((line) => ({ kind: 'text', line, width: line.width, height: line.height }));
    }
    // `EmbeddedDiagram`'s `skinParam` only seeds the nested `Previous`; this port's registered renderer inherits the
    // enclosing diagram's skinparams itself (`src/index.ts#prepareBlock`, `inheritingRenderFn`).
    const block = edgeLabelEmbedAtom(segment.source, null);
    return [{ kind: 'image', block, ...edgeLabelEmbedDimension(block) }];
  });
}

/** `SheetBlock1#initMap`'s placement of `unplaced` (`SheetBlock1.java:115-171`) at `align`. */
export function placeStripes(
  unplaced: readonly UnplacedStripe[],
  align: HorizontalAlignment | undefined,
): StateLabelStripes {
  const stacked = stackEdgeLabelStripes(unplaced, align);
  const items = unplaced.map((stripe, i): StateLabelStripe => {
    const { dx, dy } = stacked.offsets[i]!;
    return stripe.kind === 'text'
      ? { kind: 'text', line: stripe.line, dx, dy }
      : { kind: 'image', block: stripe.block, width: stripe.width, height: stripe.height, dx, dy };
  });
  return { width: stacked.width, height: stacked.height, items };
}
