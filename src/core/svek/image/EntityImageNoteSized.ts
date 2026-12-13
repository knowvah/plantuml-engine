/**
 * Port-only (ssd D2, dsd D2): an `EntityImageNote` sized by its engine's own note sizer, for an engine whose notes core
 * does not image yet. The opale fold needs an `EntityImageNote` (`graphviz-image-builder-opale.ts#foldOpaleNote`).
 * Retired by #303.
 */
import type { Entity } from '../../abel/Entity.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { EntityImageNote } from './EntityImageNote.js';

/** @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`) */
export class EntityImageNoteSized extends EntityImageNote {
  constructor(
    entity: Entity,
    skinParam: LeafImageSkinParam,
    private readonly dim: { readonly width: number; readonly height: number },
  ) {
    super(entity, skinParam);
  }

  protected override calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(this.dim.width, this.dim.height);
  }
}
