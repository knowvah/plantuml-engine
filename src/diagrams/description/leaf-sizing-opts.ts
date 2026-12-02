/**
 * dsq T5: the sizer's per-symbol inputs for a description leaf (`BoxSizingOpts`). Split out of `layout-dot-tree.ts`
 * (over the 500-line cap already). Not a port: it feeds the core sizer (`leaf-sizing-entity.ts`) what
 * `EntityImageDescription.java:172-191` reads.
 */
import type { BoxSizingOpts } from '../../core/svek/image/leaf-sizing-consts.js';
import type { DescriptiveNode } from './ast.js';
import { leafStylesOf } from './description-entity-style.js';
import type { ClassifyCtx } from './layout.js';

/**
 * The sizer's per-symbol inputs: an `EntityImageDescription` leaf with stored styles reads them (`EntityImageDescription.java:172-191`), a leaf
 * with none (a hand-built AST, dsq D2) the theme's per-symbol tiers.
 */
export function leafSizingOpts(
  ctx: Pick<
    ClassifyCtx,
    'minimumWidthFor' | 'wrapWidth' | 'fontSizeFor' | 'stereotypeFontSizeFor' | 'lineThicknessFor'
  >,
  node: DescriptiveNode,
  stereotype: readonly string[] | undefined,
): Pick<BoxSizingOpts, 'minimumWidth' | 'wrapWidth' | 'fontSize' | 'stereotypeFontSize' | 'lineThickness'> {
  const sized = node.entitySizing;
  // A note (D1, #304) or any node without `EntityImageDescription`'s three styles keeps the theme tiers; the renderer
  // reads a leaf as styled by the same test (`renderer-entity-looks.ts#leafLooks`).
  const styled = sized !== undefined && leafStylesOf(node.entityStyle) !== undefined;
  return {
    // Code review: styled leaves keep the theme's per-symbol minimumWidth/lineThickness instead of the merged style's,
    // diverging from the jar (BodyEnhanced2.java:114, #324). Revisit if #303 lands or an element-level MinimumWidth
    // (e.g. archimate's 120) shows in a conformance diff.
    // Residual (#324): the box floor (`leaf-sizing-entity.ts#measureEntityLeaf`) keeps the theme's per-symbol tier, the
    // merged style answering an element-level `MinimumWidth` (archimate's 120) the jar does not floor these boxes with
    // (`BodyEnhanced2.java:114`, `vega/stdlib/archimate/archimate_deployment`); the line thickness too.
    minimumWidth: ctx.minimumWidthFor(node.symbol),
    lineThickness: ctx.lineThicknessFor(node.symbol),
    ...(styled
      ? {
          wrapWidth: sized.wrapWidth ?? ctx.wrapWidth,
          fontSize: sized.fontTitle?.size,
          stereotypeFontSize: sized.fontStereo?.size,
        }
      : {
          wrapWidth: ctx.wrapWidth,
          fontSize: ctx.fontSizeFor(node.symbol),
          stereotypeFontSize: ctx.stereotypeFontSizeFor(node.symbol, stereotype),
        }),
  };
}
