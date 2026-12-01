/**
 * `USymbol#getSNames()` as the style layer's `SName[]`. `decoration/symbol/USymbol.ts` types an SName as a plain
 * string (its doc: the style `SName` union is not imported there), so each style query that adds a symbol's names
 * crosses that gap here, in one cast, rather than at every query site.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/decoration/symbol/USymbol.java (getSNames)
 */
import type { USymbol } from '../decoration/symbol/USymbol.js';
import type { SName } from './SName.js';

export function usymbolSNames(symbol: USymbol): readonly SName[] {
  return symbol.getSNames() as readonly SName[];
}
