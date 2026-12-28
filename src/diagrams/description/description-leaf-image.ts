/**
 * Description's answer on the port-only `leafImageOf` seam of the core svek driver (`svek-driver-seams.ts#LeafImageOf`).
 *
 * Core `GeneralImageBuilder#createEntityImageBlockInternal` builds every description leaf image (#303); the seam
 * answers `undefined` for them. Only a `NOTE` still takes {@link EntityImageNoteSized}, sized by
 * `leaf-sizing.ts#measureLeafNode` and drawn by `renderer-note.ts`. #304 moves notes.
 *
 * Not a port of an upstream class: the answer core `GraphvizImageBuilder#printEntityInternal` takes in place of
 * `GeneralImageBuilder.createEntityImageBlock` (upstream `GraphvizImageBuilder.java:386-402`).
 *
 * @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`)
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import { measureLeafNode } from '../../core/svek/image/leaf-sizing.js';
import type { LeafImageOf } from '../../core/svek/svek-driver-seams.js';
import type { Theme } from '../../core/theme.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import { descriptionSkinParamOf, nodesByEntity } from './description-node-geo.js';
import { nodeWithVisibleStereotype } from './element-grammar.js';
import { leafSizingCtx, type LeafSizingCtx } from './leaf-sizing-ctx.js';
import { leafSizingOpts } from './leaf-sizing-opts.js';
import { rawStereotypeLabels } from './parse-helpers.js';

/** What every note of one layout is sized with. */
class NoteSizer {
  private readonly ctx: LeafSizingCtx;
  private readonly fontSpec: FontSpec;
  private readonly stereotypeRules: NonNullable<DescriptionDiagramAST['stereotypeVisibilityRules']>;

  constructor(
    ast: DescriptionDiagramAST,
    theme: Theme,
    private readonly measurer: StringMeasurer,
  ) {
    this.ctx = leafSizingCtx(ast, theme);
    this.fontSpec = { family: theme.fontFamily, size: theme.fontSize };
    this.stereotypeRules = ast.stereotypeVisibilityRules ?? [];
  }

  size(node: DescriptiveNode): { width: number; height: number } {
    const { ctx } = this;
    const sized = nodeWithVisibleStereotype(node, this.stereotypeRules);
    const stereotypeRawLabels = sized.stereotype === undefined ? undefined : rawStereotypeLabels(sized.stereotype);
    const opts = {
      componentStyle: ctx.componentStyle,
      actorStyle: ctx.actorStyle,
      guillemet: ctx.guillemet,
      ...leafSizingOpts(ctx, node, sized.stereotype),
      emojiArtwork: ctx.emojiArtwork,
    };
    return measureLeafNode({ ...sized, stereotypeRawLabels }, this.fontSpec, this.measurer, opts, ctx.sprites);
  }
}

/** The `leafImageOf` seam of one description layout: a note's sized image, and core's own for every other leaf. */
export function descriptionLeafImageOf(
  ast: DescriptionDiagramAST,
  theme: Theme,
  measurer: StringMeasurer,
): LeafImageOf {
  const nodes = nodesByEntity(ast.nodes);
  const sizer = new NoteSizer(ast, theme, measurer);
  return (ent: Entity) => {
    if (ent.getLeafType() !== LeafType.NOTE) return undefined;
    const node = nodes.get(ent);
    if (node === undefined) throw new IllegalStateException(`description note ${ent.getName()} has no AST record`);
    return new EntityImageNoteSized(ent, descriptionSkinParamOf(ent), sizer.size(node));
  };
}
