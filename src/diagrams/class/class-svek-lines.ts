/**
 * What core draws of a solved class page, spliced into class's string document (csd T13, D3): the lines, the kermor
 * notes of a group and what a protected leaf draws around itself.
 *
 * Each goes through a klimt fragment with the diagram's factor as its `scale`, which is how the jar scales
 * (`TextBlockExporter.java:316-318`): a solved pass is never scaled itself.
 */
import {
  renderDrawableToFragment,
  type DrawableFragment,
  type RenderDrawableToFragmentOptions,
} from '../../core/klimt/document-shell.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { paintOf } from '../../core/svek/svek-edge-input.js';
import { drawGroupNotes, drawLines, type SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import { drawUntranslated, type UntranslatedContext } from '../../core/svek/svek-result-untranslated.js';
import type { SvekNode } from '../../core/svek/SvekNode.js';

/** A page's solved pass on the geometry it was read back as. */
export interface ClassSvekPass extends SolvedSvekPass {
  readonly measurer: StringMeasurer;
  readonly untranslated: UntranslatedContext;
  readonly nodeOfUid: ReadonlyMap<string, SvekNode>;
  /** What moved the page's read-back geometry off the pass: the document margin, or a mainframe's origin. */
  readonly shift: { readonly dx: number; readonly dy: number };
  /** The page's top in the stacked document. */
  readonly pageY: number;
  /** Puts the lines back where the ink walk left them: called before each render ({@link keepDrawState}). */
  readonly restore: () => void;
}

/** No room of its own: the document's size comes from the geometry, and the fragment only widens it. */
const NO_MIN_DIM = { width: 0, height: 0 };

function fragmentOf(pass: ClassSvekPass, uid: string, k: number, draw: (ug: UGraphic) => void): DrawableFragment {
  const { shift, pageY, measurer } = pass;
  const move = new UTranslate(shift.dx, shift.dy + pageY);
  const backcolor = paintOf(pass.untranslated.skinParam.getBackgroundColor());
  const scale = k === 1 ? {} : { scale: k };
  const options: RenderDrawableToFragmentOptions = { ...NO_MIN_DIM, measurer, uid, backcolor, ...scale };
  return renderDrawableToFragment({ drawU: (ug) => draw(ug.apply(move)) }, options);
}

/** Every line of the page, a hidden one as its comment and group (`SvekResult.java:93-99`). */
export function linesFragment(pass: ClassSvekPass, page: number, k: number): DrawableFragment {
  return fragmentOf(pass, `class-lines-${page}`, k, (ug) => drawLines(ug, pass, true));
}

/** The kermor notes of the group `uid`, which it draws before itself (`Cluster.java:315-320`). */
export function groupNotesFragment(pass: ClassSvekPass, uid: string, k: number): DrawableFragment | undefined {
  const cluster = pass.clusterOfUid.get(uid);
  if (cluster?.getNoteTopPosition() === undefined && cluster?.getNoteBottomPosition() === undefined) return undefined;
  return fragmentOf(pass, `class-notes-${uid}`, k, (ug) => drawGroupNotes(ug, pass, uid));
}

/** What the protected leaf `uid` draws around itself, never hidden with it (`SvekResult.java:87-88`). */
export function untranslatedFragment(pass: ClassSvekPass, uid: string, k: number): DrawableFragment | undefined {
  const node = pass.nodeOfUid.get(uid);
  if (node === undefined) return undefined;
  return fragmentOf(pass, `class-around-${uid}`, k, (ug) => drawUntranslated(ug, node, pass.untranslated));
}
