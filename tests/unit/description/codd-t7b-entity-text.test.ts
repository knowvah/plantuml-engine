/**
 * codd-T7b T6-B: the title alignment tiers of the theme-tier sizer class still measures with (#303 step 3). Core's
 * `EntityImageDescription` reads alignment, MinimumWidth and round corner off the style; those are jar rows in
 * `description-entity-images.authored.test.ts` (`align-*`, `minwidth-*`, `round-*`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:175,188,191
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:152-166
 * @see ~/git/plantuml/src/main/resources/skin/plantuml.skin:12,452-454
 */
import { describe, it, expect } from 'vitest';
import { titleAlignmentFor } from '../../../src/core/svek/image/leaf-sizing-entity.js';
import { HorizontalAlignment } from '../../../src/core/klimt/geom/HorizontalAlignment.js';

describe('titleAlignmentFor (T6-B)', () => {
  const L = HorizontalAlignment.LEFT;
  const C = HorizontalAlignment.CENTER;
  const R = HorizontalAlignment.RIGHT;

  it('defaults to LEFT (plantuml.skin:12 root) for a component', () => {
    expect(titleAlignmentFor('component')).toBe(L);
  });

  it('defaults to CENTER for a usecase and its business variant (plantuml.skin:452-454)', () => {
    expect(titleAlignmentFor('usecase')).toBe(C);
    expect(titleAlignmentFor('usecase-business')).toBe(C);
  });

  it('the root bucket (skinparam defaultTextAlignment) beats every skin default, usecase included (jar probe)', () => {
    expect(titleAlignmentFor('component', { root: R })).toBe(R);
    expect(titleAlignmentFor('usecase', { root: R })).toBe(R);
    expect(titleAlignmentFor('usecase', { root: L })).toBe(L);
  });

  it("the element's own bucket beats both", () => {
    expect(titleAlignmentFor('component', { own: C, root: R })).toBe(C);
    expect(titleAlignmentFor('usecase', { own: L, root: R })).toBe(L);
  });
});
