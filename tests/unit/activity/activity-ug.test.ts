/**
 * #445: the activity body is drawn on one `UGraphicSvg` (`activity-ug.ts`). These pin what the shape helpers hand it
 * and what `finish()` yields.
 */
import { describe, it, expect } from 'vitest';
import { UPath } from '../../../src/core/klimt/shape/UPath.js';
import { resolveTheme } from '../../../src/core/theme.js';
import { ACTIVITY_SHADOW_FILTER_REF } from '../../../src/diagrams/activity/activity-shadow.js';
import {
  drawCircle,
  drawLine,
  drawPath,
  drawPolygon,
  drawRect,
  openActivityGraphic,
} from '../../../src/diagrams/activity/activity-ug.js';
import { drawnMarkup } from '../../helpers/activity-drawn.js';
import { measured } from './measured-theme.js';

const theme = measured(resolveTheme('default'));
const INK = { fill: '#ABCDEF', stroke: '#123456', strokeWidth: 2 } as const;
const STYLE = 'style="stroke:#123456;stroke-width:2;"';

describe('shape helpers: ug.apply(color).apply(back.bg()).apply(stroke).draw(shape)', () => {
  it('a rectangle, its corner the diameter `URectangle#rounded` takes', () => {
    const svg = drawnMarkup(theme, (ug) => drawRect(ug, { x: 1, y: 2, width: 30, height: 20 }, { ...INK, round: 10 }));
    expect(svg).toBe(`<rect x="1" y="2" width="30" height="20" fill="#ABCDEF" ${STYLE} rx="5" ry="5"/>`);
  });

  it('a line between two page points', () => {
    const svg = drawnMarkup(theme, (ug) => drawLine(ug, { x: 1, y: 2 }, { x: 11, y: 22 }, INK));
    expect(svg).toBe(`<line x1="1" y1="2" x2="11" y2="22" ${STYLE}/>`);
  });

  it('a dashed line', () => {
    const ink = { stroke: '#123456', strokeWidth: 1, strokeDasharray: '4,2' };
    const svg = drawnMarkup(theme, (ug) => drawLine(ug, { x: 0, y: 0 }, { x: 10, y: 0 }, ink));
    expect(svg).toBe(
      '<line x1="0" y1="0" x2="10" y2="0" style="stroke:#123456;stroke-width:1;stroke-dasharray:4,2;"/>',
    );
  });

  it('a polygon through page points', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 5, y: 8 },
    ];
    const svg = drawnMarkup(theme, (ug) => drawPolygon(ug, points, INK));
    expect(svg).toBe(
      '<polygon points="0,0,10,0,5,8" fill="#ABCDEF" ' +
        'style="stroke:#123456;stroke-width:2;stroke-linejoin:miter;stroke-miterlimit:10;"/>',
    );
  });

  it('a circle by centre and radius', () => {
    const svg = drawnMarkup(theme, (ug) => drawCircle(ug, 20, 30, 5, INK));
    expect(svg).toBe(`<ellipse cx="20" cy="30" rx="5" ry="5" fill="#ABCDEF" ${STYLE}/>`);
  });

  it('a path in page coordinates', () => {
    const path = UPath.none();
    path.moveTo(1, 2);
    path.lineTo(3, 4);
    const svg = drawnMarkup(theme, (ug) => drawPath(ug, path, INK));
    expect(svg).toBe(`<path d="M1,2 L3,4" ${STYLE} fill="#ABCDEF"/>`);
  });
});

describe('openActivityGraphic#finish', () => {
  const box = { x: 10, y: 10, width: 30, height: 20 };

  // `ensureVisible(x + width + 2 * deltaShadow, ...)` (`SvgGraphics.java:639`), `maxX = (int) (x + 1)` (`:135-140`).
  it('folds every drawn shape into the extent (`SvgGraphics#ensureVisible`)', () => {
    const graphic = openActivityGraphic(theme);
    drawRect(graphic.ug, box, INK);
    expect(graphic.finish()).toEqual({
      body: `<rect x="10" y="10" width="30" height="20" fill="#ABCDEF" ${STYLE}/>`,
      shadowed: false,
      maxX: 41,
      maxY: 31,
    });
  });

  it('names the page filter on a shadowed shape and reports it', () => {
    const graphic = openActivityGraphic(theme);
    drawRect(graphic.ug, box, { ...INK, deltaShadow: 4 });
    const drawn = graphic.finish();
    expect(drawn.shadowed).toBe(true);
    expect(drawn.body).toContain(`filter="${ACTIVITY_SHADOW_FILTER_REF}"`);
    expect(drawn.body).not.toContain('<filter');
  });

  it('starts from the 10 by 10 an empty `SvgGraphics` has (`SvgGraphics.java:121-122`)', () => {
    expect(openActivityGraphic(theme).finish()).toEqual({ body: '', shadowed: false, maxX: 10, maxY: 10 });
  });
});
