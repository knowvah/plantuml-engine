/**
 * What drawing a pass leaves on it, kept so that the pass can be drawn again (csd T13, D5).
 *
 * Upstream walks `SvekResult#drawU` once for the ink and once for the document. Both calls move the qualifier boxes
 * apart (`SvekNode#fixOverlap`, which moves the line's start with them) and set the ends of a `LinkConstraint`, so the
 * second one starts from what the first left. A library caller may render one laid-out geometry any number of times:
 * each render must start from the ink walk's state, as upstream's only one does.
 *
 * Port-only: upstream draws each pass's document once.
 */
import type { Bibliotekon } from './Bibliotekon.js';

/** The pass's draw state now; the answer puts it back. */
export function keepDrawState(bibliotekon: Bibliotekon): () => void {
  const restores = bibliotekon
    .allLines()
    .flatMap((line) => [line.keepStart(), line.getLink().getLinkConstraint()?.keepPosition()]);
  return () => {
    for (const restore of restores) restore?.();
  };
}
