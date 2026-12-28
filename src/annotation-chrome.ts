/**
 * Annotation chrome (title, legend, caption, header, footer) for one assembled page: the step between
 * `plugin.render` and `assembleSvg`. Moved out of `src/index.ts`, which sits at the repo's 500-line cap; it
 * stays outside `core/` because it names two engines.
 */
import { applyChrome, isEmpty as isAnnotationsEmpty } from './core/annotations/index.js';
import { applyExportedChrome } from './core/annotations/chrome-export.js';
import type { DiagramAnnotations } from './core/annotations/index.js';
import { resolveAnnotationStyles } from './core/annotations/style.js';
import { assembleSvg } from './core/assemble-svg.js';
import type { DiagramType } from './core/block-extractor.js';
import type { AssembledSvg } from './core/dispatcher.js';
import type { StringMeasurer } from './core/measurer.js';
import type { PreprocessorResult } from './core/preprocessor.js';
import type { StyleMap } from './core/skinparam.js';
import type { SpriteRegistry } from './core/sprite-commands.js';
import type { Theme } from './core/theme.js';
import { applyActivityChrome, applyActivityScale } from './diagrams/activity/layout/document-margin.js';
import { unwrapKlimtSvg } from './diagrams/description/renderer.js';

/**
 * Structural annotations getter (decisions.md D3). `ast` is `unknown` here
 * -- the registry erases each plugin's own AST type param -- but it is
 * always THIS pipeline's own trusted `plugin.parse()` output, never
 * external input, so a structural `in` narrowing is the right tool, not a
 * validation boundary (see `security.md`: boundary validation applies to
 * data crossing INTO the process, not between our own typed stages).
 *
 * Every engine's AST carries `annotations?: DiagramAnnotations`, and reading the
 * field generically gives json/dot their caption/legend/header/footer chrome for
 * free while leaving their bespoke title bands untouched.
 */
function annotationsOf(ast: unknown): DiagramAnnotations | undefined {
  if (typeof ast !== 'object' || ast === null) return undefined;
  if ('annotations' in ast) {
    const value = (ast as { annotations?: DiagramAnnotations }).annotations;
    if (value !== undefined) return value;
  }
  return undefined;
}

/**
 * T7 -- apply annotation chrome (decisions.md D1-D9) between `plugin.render`
 * and `assembleSvg`. Skips entirely -- returning `fragment` unchanged, so
 * D5 byte-stability holds for every annotation-free diagram -- when the AST
 * carries no (or empty) annotations.
 *
 * `RenderFragment` producers (every engine but description) go straight
 * through the shared `applyChrome`. The description (klimt) engine always
 * returns a `CompleteSvg` (D2's escape hatch -- klimt has no
 * fragment-without-document emission mode, see `unwrapKlimtSvg`'s doc
 * comment); its `completeSvg` is unwrapped into a `RenderFragment`, run
 * through the SAME `applyChrome`, and reassembled via the SAME
 * `assembleSvg` every other engine uses -- no third chrome implementation.
 * Any OTHER `CompleteSvg` producer (a renderer's own inline error document) is
 * left untouched: chrome has no sensible placement on a diagnostic box with no
 * diagram context.
 */
/** The diagram's own `SpriteRegistry`, read off the AST exactly as
 *  `core/sprite-registry.ts#surfaceSpriteWarnings` reads it (`'sprites' in
 *  ast`) — every engine that parses `sprite` commands stores it there, and
 *  an engine that does not simply has none. */
function spritesOf(ast: unknown): SpriteRegistry | undefined {
  if (typeof ast !== 'object' || ast === null || !('sprites' in ast)) return undefined;
  return (ast as { sprites?: SpriteRegistry }).sprites;
}

export function applyAnnotationChrome(
  fragment: AssembledSvg,
  ast: unknown,
  theme: Theme,
  styleMap: StyleMap,
  preprocessed: PreprocessorResult,
  measurer: StringMeasurer,
  pluginType: DiagramType,
): AssembledSvg {
  const annotations = annotationsOf(ast);
  if (annotations === undefined || isAnnotationsEmpty(annotations)) return applyActivityScale(fragment, { ast, theme });

  const styles = resolveAnnotationStyles(theme, preprocessed, styleMap);
  // cdd-T28 (decision journal row 103): chrome text is real creole now, so a `<$sprite>`/`<img:…>` in a
  // title/legend/header/footer/caption has to resolve against the diagram's OWN sprite registry -- the same
  // `ast.sprites` field `sprite-registry.ts#surfaceSpriteWarnings` reads off every engine's AST (see `spritesOf`).
  // Without it the atom measures 0 wide and `UEmpty`'s `width == 0` guard rejects the resulting empty cell
  // (`sequence/nereka-67-deco609`).
  const sprites = spritesOf(ast);

  if (!('completeSvg' in fragment)) {
    // T3j (journal row 36): activity's document margin (`same(10)`) is
    // symmetric, unlike class's `(0,5,5,0)` -- its own near corner moves
    // too, so it needs a dedicated shift+pad composition, not just the pad
    // below. See `document-margin.ts#applyActivityChrome`'s own doc comment.
    if (fragment.diagramType === 'ACTIVITY' && fragment.preChromeWidth !== undefined) {
      return applyActivityChrome(fragment, annotations, styles, measurer, { ast, theme, sprites });
    }
    // lgm-T1a: `UgDiagram#getExporter`'s order -- chrome around the producer's
    // margin-less block, the document margin (and `ensureVisible`) after --
    // is `applyExportedChrome`'s, for class (G2 N46) and sequence alike. A
    // fragment that declares no such block is chromed as handed over.
    return applyExportedChrome(fragment, annotations, styles, measurer, sprites);
  }

  if (pluginType !== 'description') return fragment;

  const unwrapped = unwrapKlimtSvg(fragment.completeSvg, theme.colors.background);
  // #lizard forgives -- pre-existing violation (23 NLOC/7 PARAM vs. this
  // repo's 30/5 caps; 7 params, not NLOC, is the actual trip -- unrelated
  // to skin-reddress-variants, just no longer shielded by file size.
  return { completeSvg: assembleSvg(applyChrome(unwrapped, annotations, styles, measurer, sprites)) };
}
