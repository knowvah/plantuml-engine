/**
 * Whether an atom reaches the line: `StripeSimple#addSprite` adds an `AtomSprite` when the container holds the sprite,
 * whatever its size, and adds nothing when it does not (the line of nothing else then falls back to one space).
 * Both `AtomOps` bundles that draw a sheet answer `isDrawable` through this.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/creole/legacy/StripeSimple.java:228-236
 */
import type { CreoleAtom } from './klimt/creole/atom/Atom.js';
import type { StringBounder } from './klimt/font/StringBounder.js';
import type { AtomImageResolver } from './creole-atoms.js';

export function isDrawableAtom(
  atom: CreoleAtom,
  resolve: AtomImageResolver | undefined,
  stringBounder: StringBounder,
): boolean {
  if (atom.kind !== 'inline' || atom.atom.kind !== 'sprite') return true;
  return resolve?.(atom.atom, () => stringBounder, atom.ambientFont) !== undefined;
}
