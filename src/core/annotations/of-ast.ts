/**
 * What the page parts of a diagram are read from, off any engine's AST: its annotations and its sprites. Moved
 * out of `src/annotation-chrome.ts` so that the xdot export (`core/xdot-export/`) reads them the same way.
 */
import type { SpriteRegistry } from '../sprite-commands.js';
import type { DiagramAnnotations } from './model.js';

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
export function annotationsOf(ast: unknown): DiagramAnnotations | undefined {
  if (typeof ast !== 'object' || ast === null) return undefined;
  if ('annotations' in ast) {
    const value = (ast as { annotations?: DiagramAnnotations }).annotations;
    if (value !== undefined) return value;
  }
  return undefined;
}

/** The diagram's own `SpriteRegistry`, read off the AST exactly as
 *  `core/sprite-registry.ts#surfaceSpriteWarnings` reads it (`'sprites' in
 *  ast`) — every engine that parses `sprite` commands stores it there, and
 *  an engine that does not simply has none. */
export function spritesOf(ast: unknown): SpriteRegistry | undefined {
  if (typeof ast !== 'object' || ast === null || !('sprites' in ast)) return undefined;
  return (ast as { sprites?: SpriteRegistry }).sprites;
}
