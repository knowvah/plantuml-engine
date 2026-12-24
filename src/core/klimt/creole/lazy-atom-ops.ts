/**
 * PORT-ONLY (ADR-9): the `AtomOps` the creole sheets of one skin param share, built on first use. Its base font is the
 * root style of the builder current THEN: atoms are measured and drawn after the parse has dispatched every
 * declaration, so that is the final builder.
 *
 * Every member is forwarded. A wrapper without `isDrawable` keeps an atom upstream never adds, and a line of only an
 * unknown sprite loses its height (`StripeSimple.java:122-127, 228-236`; #350).
 */
import type { AtomOps } from './Sea.js';

export function lazyAtomOps(create: () => AtomOps): AtomOps {
  let atomOps: AtomOps | undefined;
  const get = (): AtomOps => (atomOps ??= create());
  return {
    isDrawable: (atom, stringBounder) => get().isDrawable?.(atom, stringBounder) ?? true,
    calculateDimension: (atom, stringBounder) => get().calculateDimension(atom, stringBounder),
    getStartingAltitude: (atom, stringBounder) => get().getStartingAltitude(atom, stringBounder),
    drawU: (atom, ug) => get().drawU(atom, ug),
  };
}
