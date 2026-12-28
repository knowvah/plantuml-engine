/**
 * State's answer on the port-only `leafImageOf` seam of the core svek driver (`svek-driver-seams.ts#LeafImageOf`).
 *
 * Core `GeneralImageBuilder#createEntityImageBlockInternal` builds every state leaf image (#303); the seam answers
 * `undefined` for them. Only a `NOTE` still takes {@link EntityImageNoteSized}, sized by
 * `state-note-layout.ts#measureNote`: core `EntityImageNote` differs on 21 of 169 state notes, and the opale fold needs
 * an `EntityImageNote` (`graphviz-image-builder-opale.ts#foldOpaleNote`). #304 moves notes.
 *
 * Not a port of an upstream class: the answer core `GraphvizImageBuilder#printEntityInternal` takes in place of
 * `GeneralImageBuilder.createEntityImageBlock` (upstream `GraphvizImageBuilder.java:386-402`).
 *
 * @see src/core/svek/svek-driver-seams.ts (`LeafImageOf`)
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { EntityImageNoteSized } from '../../core/svek/image/EntityImageNoteSized.js';
import type { LeafImageSkinParam } from '../../core/svek/image/AbstractEntityImage.js';
import type { LeafImageOf } from '../../core/svek/svek-driver-seams.js';
import type { Theme } from '../../core/theme.js';
import type { StateDiagramAST } from './ast.js';
import type { StateNote } from './ast-notes.js';
import { measureNote } from './state-note-layout.js';

/** What a note is sized with: the layout's theme and measurer. */
export interface StateLeafImageContext {
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
  readonly skinParam: LeafImageSkinParam;
}

/** The `leafImageOf` seam of one state layout: a note's sized image, and core's own for every other leaf. */
export function stateLeafImageOf(ast: StateDiagramAST, ctx: StateLeafImageContext): LeafImageOf {
  const notes = new Map<Entity, StateNote>();
  for (const note of ast.notes ?? []) if (note.entity !== undefined) notes.set(note.entity, note);
  return (ent) => {
    const note = notes.get(ent);
    if (note === undefined) return undefined;
    return new EntityImageNoteSized(ent, ctx.skinParam, measureNote(note.text, ctx.theme, ctx.measurer));
  };
}
