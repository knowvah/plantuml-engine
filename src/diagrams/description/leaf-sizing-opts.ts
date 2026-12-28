/**
 * dsq T5: the sizer's per-symbol inputs for a description note (`BoxSizingOpts`). Not a port: it feeds the core sizer
 * (`leaf-sizing.ts`) the theme tiers, until #304 moves the note image into core.
 */
import type { BoxSizingOpts } from '../../core/svek/image/leaf-sizing-consts.js';
import type { DescriptiveNode } from './ast.js';
import type { LeafSizingCtx } from './leaf-sizing-ctx.js';

/** The sizer's per-symbol inputs for a note: the theme's per-symbol tiers. */
export function leafSizingOpts(
  ctx: Pick<
    LeafSizingCtx,
    'minimumWidthFor' | 'wrapWidth' | 'fontSizeFor' | 'stereotypeFontSizeFor' | 'lineThicknessFor'
  >,
  node: DescriptiveNode,
  stereotype: readonly string[] | undefined,
): Pick<BoxSizingOpts, 'minimumWidth' | 'wrapWidth' | 'fontSize' | 'stereotypeFontSize' | 'lineThickness'> {
  return {
    minimumWidth: ctx.minimumWidthFor(node.symbol),
    lineThickness: ctx.lineThicknessFor(node.symbol),
    wrapWidth: ctx.wrapWidth,
    fontSize: ctx.fontSizeFor(node.symbol),
    stereotypeFontSize: ctx.stereotypeFontSizeFor(node.symbol, stereotype),
  };
}
