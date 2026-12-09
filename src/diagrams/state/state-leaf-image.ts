/**
 * ssd D2: state's leaf images for the core svek driver, through the port-only `leafImageOf` seam
 * (`svek-driver-seams.ts#LeafImageOf`) until #303 moves state's leaf images into core.
 *
 * Each answer carries what `SvekNode` reads off an `IEntityImage` (`calculateDimension`, `getShapeType`, `getShield`,
 * `getOverscanX`, `isHidden`, and `getPorts`/`getMaxWidthFromLabelForEntryExit` for the two HTML node shapes), sized by
 * state's own sizers: `state-leaf-node.ts#stateLeafSize` for a state leaf (`measureState`, the border-point box, the
 * JSON table) and `state-note-layout.ts#measureNote` for a note. Its `drawU` throws: state's renderer draws leaves (D3).
 *
 * Measured routing (ssd journal, `measurements/leaf-seam.mts` over the 674 state snapshot inputs): the pseudostate
 * shapes core images equal on every input (`CIRCLE_START`, `JUNCTION`, `CIRCLE_END`, `STATE_CHOICE`,
 * `STATE_FORK_JOIN`; `SYNCHRO_BAR` is the same `EntityImageSynchroBar`) answer `undefined`, so core
 * `GeneralImageBuilder` builds them. A `STATE` leaf takes the adapter: four of its five upstream images
 * (`EntityImageStateBorder`, `EntityImageStateEmptyDescription`, `EntityImageState2`, the OO symbol of
 * `EntityImageState`) have no core port (`GeneralImageBuilder.java:130-142`). A `NOTE` takes {@link StateNoteImage}:
 * core `EntityImageNote` differs on 21 of 169 notes, and the opale fold needs an `EntityImageNote`
 * (`graphviz-image-builder-opale.ts#foldOpaleNote`).
 *
 * Not a port of an upstream class: the answer core `GraphvizImageBuilder#printEntityInternal` takes in place of
 * `GeneralImageBuilder.createEntityImageBlock` (upstream `GraphvizImageBuilder.java:386-402`), typed on core
 * `SvekNodeImage` (upstream `IEntityImage`).
 *
 * @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`)
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { EntityImageNote } from '../../core/svek/image/EntityImageNote.js';
import { Margins } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import type { LeafImageSkinParam } from '../../core/svek/image/AbstractEntityImage.js';
import { Ports } from '../../core/svek/Ports.js';
import type { ShapeType } from '../../core/svek/ShapeType.js';
import type { LeafImageOf } from '../../core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../core/svek/SvekNode.js';
import { UnportedError } from '../../core/svek/UnportedError.js';
import type { Theme } from '../../core/theme.js';
import type { StateDiagramAST } from './ast.js';
import type { StateNote } from './ast-notes.js';
import { measureNote } from './state-note-layout.js';
import { stateLeafSize, type StateLeafSize } from './state-leaf-node.js';
import { statesByEntity, tbLrOf } from './state-ast-walk.js';

/** The issue that moves state's leaf images into core and retires this adapter. */
const RETIRING_ISSUE = '#303';

/** The leaf types core images equal on every measured input: core `GeneralImageBuilder` builds them. */
const CORE_LEAF_TYPES: ReadonlySet<LeafType> = new Set([
  LeafType.CIRCLE_START,
  LeafType.JUNCTION,
  LeafType.CIRCLE_END,
  LeafType.STATE_CHOICE,
  LeafType.STATE_FORK_JOIN,
  LeafType.SYNCHRO_BAR,
]);

/** A state leaf's image for the driver: state's measured size, no drawing (D2). */
export class StateLeafImage implements SvekNodeImage {
  constructor(
    private readonly entity: Entity,
    private readonly size: StateLeafSize,
  ) {}

  calculateDimension(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(this.size.width, this.size.height);
  }

  drawU(_ug: UGraphic): void {
    throw new UnportedError(`state leaf drawU of ${this.describe()}`, RETIRING_ISSUE);
  }

  getShapeType(): ShapeType {
    return this.size.shapeType;
  }

  /** No state leaf is shielded: state links carry no qualifier (`SvekNode#isShielded`). */
  getShield(_stringBounder: StringBounder): Margins {
    return Margins.NONE;
  }

  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }

  /** `AbstractEntityImage#isHidden` (`AbstractEntityImage.java:64-66`): the entity's, through its parent chain. */
  isHidden(): boolean {
    return this.entity.isHidden();
  }

  /** `EntityImageJson`'s one-cell table: no port rows (`state-leaf-node.ts`, maruju-55). */
  getPorts(_stringBounder: StringBounder): Ports {
    return new Ports();
  }

  /** The leaf's name and type, for an error message. */
  private describe(): string {
    return `${this.entity.getName()} (${String(this.entity.getLeafType())})`;
  }

  getMaxWidthFromLabelForEntryExit(_stringBounder: StringBounder): number {
    if (this.size.labelWidth === undefined)
      throw new UnportedError(`a port label width on the non-port state leaf ${this.describe()}`);
    return this.size.labelWidth;
  }
}

/** A state note: core `EntityImageNote` (the opale fold sets its line), sized by state's note sizer (D2). */
export class StateNoteImage extends EntityImageNote {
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

/** What the adapter sizes with: the layout's theme and measurer. */
export interface StateLeafImageContext {
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  readonly skinParam: LeafImageSkinParam;
}

/** The `leafImageOf` seam of one state layout. */
export function stateLeafImageOf(ast: StateDiagramAST, ctx: StateLeafImageContext): LeafImageOf {
  const states = statesByEntity(ast.states);
  const notes = new Map<Entity, StateNote>();
  for (const note of ast.notes ?? []) if (note.entity !== undefined) notes.set(note.entity, note);
  const leafCtx = {
    theme: ctx.theme,
    measurer: ctx.measurer,
    rankdir: tbLrOf(ast),
    hideEmptyDescription: ast.hideEmptyDescription ?? false,
  };
  return (ent) => {
    const leafType = ent.getLeafType();
    if (leafType !== undefined && CORE_LEAF_TYPES.has(leafType)) return undefined;
    const note = notes.get(ent);
    if (note !== undefined)
      return new StateNoteImage(ent, ctx.skinParam, measureNote(note.text, ctx.theme, ctx.measurer));
    const state = states.get(ent);
    // Only CORE_LEAF_TYPES are core's to build; any other leaf state's parser made carries a record.
    if (state === undefined) throw new IllegalStateException(`state leaf ${ent.getName()} has no AST record`);
    return new StateLeafImage(ent, stateLeafSize(state, leafCtx));
  };
}
