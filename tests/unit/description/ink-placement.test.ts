/**
 * The document margin of G1b/J1, mechanism C: `SvekResult#calculateDimension` walks the drawn ink and moves the whole
 * pass so its minimum sits at (6, 6) (`SvekResult.java:126-135`, `moveDelta`). The walk is description's own body
 * (`minMaxOf`), so where a node lands depends on the ink of its shape, on each axis apart.
 *
 * The actor's one-letter display keeps the label narrower than the stickman, whose ink then decides.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { layoutDescription, type DescriptionGeometry } from '../../../src/diagrams/description/layout.js';
import { descriptionAst } from './parse-description-ast.js';

/** `LimitFinder#drawRectangle` starts one above and left of the box, so a box at 7 has its ink at 6. */
const RECT_MIN = 7;
/** `ActorStickMan` inks from `thickness()` 0.5 in on both axes (component/zanibo-14-sami874: ellipse cy=14). */
const ACTOR_MIN = 5.5;

function laidOut(...lines: string[]): DescriptionGeometry {
  const ast = descriptionAst(parseDescription({ lines, type: 'description' }));
  return layoutDescription(ast, defaultTheme, new FormulaMeasurer());
}

function at(geo: DescriptionGeometry, id: string): { x: number; y: number } {
  const { x, y } = geo.nodes.find((n) => n.id === id)!;
  return { x, y };
}

describe('mechanism C ink-extent margin', () => {
  it('anchors the first of two boxes at (7,7): the ink starts one before the box', () => {
    const geo = laidOut('component a', 'component b');
    expect(at(geo, 'a')).toEqual({ x: RECT_MIN, y: RECT_MIN });
  });

  it('anchors the first of two actors at (5.5,5.5): the stickman starts half a unit into its box', () => {
    const geo = laidOut('actor a', 'actor b');
    expect(at(geo, 'a').x).toBeCloseTo(ACTOR_MIN, 6);
    expect(at(geo, 'a').y).toBeCloseTo(ACTOR_MIN, 6);
  });

  it('takes each axis’s minimum from whichever shape has it', () => {
    // The box is leftmost and the taller actor topmost: dx comes from the box, dy from the actor.
    const geo = laidOut('component r', 'actor a');
    expect(at(geo, 'r').x).toBeCloseTo(RECT_MIN, 6);
    expect(at(geo, 'a').y).toBeCloseTo(ACTOR_MIN, 6);
    expect(at(geo, 'r').y).toBeGreaterThan(RECT_MIN);
  });
});

describe('a mainframe draws the raw svek frame (lgm-T1c)', () => {
  // `DiagramChromeFactory.java:127, 315-319`: the framed body's `calculateDimension` is never asked, so nothing moves.
  it('keeps the svek positions and frames the ink as drawn, the block being the same size', () => {
    const plain = laidOut('component a', 'component b');
    const framed = laidOut('mainframe f', 'component a', 'component b');
    const { x, y } = at(framed, 'a');
    expect({ x, y }).not.toEqual(at(plain, 'a'));
    expect(framed.frameInk).toMatchObject({ minX: x - 1, minY: y - 1 });
    expect([framed.preChromeWidth, framed.preChromeHeight]).toEqual([plain.preChromeWidth, plain.preChromeHeight]);
  });

  it('gives no frame ink unframed', () => {
    expect(laidOut('component a', 'component b').frameInk).toBeUndefined();
  });
});
