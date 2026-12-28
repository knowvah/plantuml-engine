/**
 * State text measuring for what state still draws itself: a composite's title and entry/exit zone
 * (`state-cluster-style.ts`), a transition's label and a note. Every leaf's image, and so its size, is core's
 * (`GeneralImageBuilder#createEntityImageBlockInternal`, #303).
 *
 * Also the fixed sizes of the shared `[*]` circles the pass names before core builds their images
 * (`CircleStart.java:52`, `CircleEnd.java:55`), and a composite's own colour, link and stereotype fields.
 */
import type { State } from './ast.js';
import { stateColorsOf, type StateColors } from './state-colors.js';
// T1: the ONE `Display#getWithNewlines` port -- upstream builds a state's
// display/description text via the SAME method (`CommandCreateState.java
// :195,204`, `BodierSimple.java:61`'s `getWithNewlines2`), not the former
// real-newline-splitting `splitCreoleLines` this replaced (`core/edge-
// label-box.ts`).
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import type { FontSpec, StringMeasurer } from '../../core/measurer.js';
import type { StateUrl } from './state-geo-types.js';
// G1/G23 (mission state-declared-size-fix, D1): the ONE creole seam. Every `measurer.measure` this file used to run
// on display/description/field text is now a `stateCreoleBlock` call -- see that module's doc comment.
import type { StateCreoleOpts, StateStyledTextLine } from './state-sizing-creole.js';
import { stateCreoleBlock } from './state-sizing-creole.js';

// ---------------------------------------------------------------------------
// Creole line splitting
// ---------------------------------------------------------------------------

/**
 * T1: `splitDisplayLines(text).lines`, `align` discarded -- state body/name
 * text renders LEFT-aligned unconditionally (`renderer-box.ts`'s own doc
 * comment on body-line placement), never derived from a `\l`/`\r` escape
 * here (a pre-existing, out-of-scope gap, unaffected by this rewire). Local
 * wrapper -- every one of this file's own 6 call sites
 * below and its 3 re-export consumers (`state-composite-{header,sizing,
 * cluster}.ts`) only ever need the line array.
 */
export function splitStateDisplayLines(text: string): readonly string[] {
  return splitDisplayLines(text).lines;
}

// ---------------------------------------------------------------------------
// Fixed-size pseudostate table (§1 of mechanisms.md)
// ---------------------------------------------------------------------------

/** CircleStart.java:52 — `[*]` used as a transition SOURCE, or `<<start>>`. */
export const CIRCLE_START_SIZE = 20;
/** CircleEnd.java:55 — `[*]` used as a transition TARGET, or `<<end>>`. */
export const CIRCLE_END_SIZE = 22;

// ---------------------------------------------------------------------------
// Render-time text metrics (mission G4 S2, mechanism 5)
// ---------------------------------------------------------------------------
//
// The renderer (renderer-box.ts/renderer-pseudostate.ts) has no
// `StringMeasurer` of its own (a pure-function, DOM-free design constraint —
// see StateNodeGeo.headerLines's own doc comment) — per-line measured widths
// for jar's exact `textLength="..."` centering must be computed HERE, once,
// at layout time, and threaded through StateNodeGeo, mirroring the class
// engine's `ClassifierGeo.rows[].width` precedent.

/** Header (display/name) lines, pre-measured — `kind:'normal'` leaf boxes.
 *  Jar-verified jocela-05-niba392 (1 line), votoki-67-gufa610 (1 line,
 *  centered against a WIDER body-dominated box). */
export function measureTextLines(
  displayText: string,
  font: FontSpec,
  measurer: StringMeasurer,
  // G1: the SAME creole options the SIZER measured this text with -- the
  // sizer and the renderer must see one block, not two (D1).
  opts: StateCreoleOpts = {},
): readonly StateStyledTextLine[] {
  return stateCreoleBlock(splitStateDisplayLines(displayText), font, measurer, opts).lines;
}

/**
 * Body/description lines, pre-measured — `kind:'normal'` leaf boxes.
 * Jar-verified votoki-67-gufa610 (2 lines), gefefe-91-xoge233 (`IDLE :`,
 * a truly empty captured line — jar substitutes a literal single SPACE
 * character for the row rather than drawing a zero-width empty `<text>`;
 * `textLength="3.85"`, content U+00A0 NBSP, NOT a plain U+0020 space --
 * confirmed byte-for-byte against the fixture's raw UTF-8, `\xc2\xa0` --
 * SAME NBSP-substitution convention the class engine's own creole atom
 * renderer already documents, `renderer-classifier-box.ts#renderRowAtoms`'s
 * `atom.renderText`/`renderWidth` doc comment, `DriverTextSvg.java`'s
 * whitespace-only-run branch). This is a render-time cosmetic substitution
 * only — it does NOT affect `hasBody`/box-height decisions elsewhere
 * (state-sizing.ts's own `measureNormalState`, which counts ARRAY entries,
 * not string emptiness — a blank description line already contributes one
 * full `theme.fontSize` of height either way).
 */
export function measureBodyTextLines(
  description: readonly string[] | undefined,
  font: FontSpec,
  measurer: StringMeasurer,
  // G1: see {@link measureTextLines}'s own `opts` note.
  opts: StateCreoleOpts = {},
): readonly StateStyledTextLine[] {
  // The NBSP substitution for a truly empty captured line now lives in
  // `state-sizing-creole.ts#blankLine` (the seam reports NO line at all for
  // an empty string), so every consumer of a creole block gets it.
  return stateCreoleBlock((description ?? []).flatMap(splitStateDisplayLines), font, measurer, opts).lines;
}

/**
 * What a composite's own box carries onto its `StateNodeGeo` beside its style (`state-cluster-style.ts
 * #clusterGeoFields`, which measures its title and its entry/exit zone and reads its zone colours as
 * `InnerStateAutonom.java:76-120` does): its raw `color`, link, `Colors` and stereotype. Every leaf's image is core's
 * (#303).
 */
interface StateGeoTextFields {
  color?: string;
  /** stdd T3d -- see `StateNodeGeo.url`. */
  url?: StateUrl;
  /** stdd T3a: the state's `Colors` reads (`state-colors.ts`). */
  stateColors?: StateColors;
  /** mission G4 S9 -- see `StateNodeGeo.stereotype`'s own doc comment. */
  stereotype?: string;
}

/** A composite's own fields (`state-composite-autonom.ts`, `state-composite-concurrent.ts`). */
export function buildStateGeoTextFields(state: State): StateGeoTextFields {
  const fields: StateGeoTextFields = {};
  if (state.color !== undefined) fields.color = state.color;
  const url = state.link;
  if (url !== undefined) fields.url = url;
  const stateColors = stateColorsOf(state);
  if (stateColors !== undefined) fields.stateColors = stateColors;
  if (state.stereotype !== undefined) fields.stereotype = state.stereotype;
  return fields;
}
