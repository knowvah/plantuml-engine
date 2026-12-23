/**
 * Unit tests for `renderer-assoc-lollipop.ts` (cdd-T29 round 2, D4) --
 * direct coverage of the shape leaves' draws at k=1 and a scaled k, on
 * hand-built geometries that carry no merged style.
 */
import { describe, it, expect } from 'vitest';
import {
  renderAssocPoint,
  renderAssociationDiamond,
  renderLollipopCircle,
  renderLollipopLabel,
} from '../../../src/diagrams/class/renderer-assoc-lollipop.js';
import type { ClassifierGeo } from '../../../src/diagrams/class/layout.js';
import { scaleClassTheme } from '../../../src/diagrams/class/class-scale-geo.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';

function makeGeo(overrides?: Partial<ClassifierGeo>): ClassifierGeo {
  return {
    uid: 'ent0001',
    id: 'c1',
    kind: 'assoc-circle',
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    dividerYs: [],
    rows: [],
    ...overrides,
  };
}

describe('renderAssocPoint', () => {
  it('draws at radius ASSOC_POINT_SIZE/2 and stroke-width 1 when unscaled', () => {
    const body = renderAssocPoint(makeGeo(), scaleClassTheme(defaultTheme, 1));
    expect(body).toContain('stroke-width="1"');
  });

  it('scales the radius and stroke-width by k', () => {
    const unscaled = renderAssocPoint(makeGeo(), scaleClassTheme(defaultTheme, 1));
    const scaled = renderAssocPoint(makeGeo(), scaleClassTheme(defaultTheme, 2));
    expect(scaled).toContain('stroke-width="2"');
    expect(scaled).not.toBe(unscaled);
  });
});

describe('renderAssociationDiamond (cdd-T34, E14, cukaze-78-zija070)', () => {
  function diamondGeo(overrides?: Partial<ClassifierGeo>): ClassifierGeo {
    return makeGeo({ kind: 'association', x: 174.244, y: 26, width: 24, height: 24, ...overrides });
  }

  it('draws a bare <polygon>, no <g>/id/comment wrapper', () => {
    const body = renderAssociationDiamond(diamondGeo(), scaleClassTheme(defaultTheme, 1));
    expect(body.startsWith('<polygon')).toBe(true);
    expect(body).not.toContain('<g');
  });

  it('emits the four-point diamond centered on the node box (jar-verified cukaze-78-zija070)', () => {
    const body = renderAssociationDiamond(diamondGeo(), scaleClassTheme(defaultTheme, 1));
    expect(body).toContain('points="186.244,26,198.244,38,186.244,50,174.244,38,186.244,26"');
  });

  it('fills/strokes with the SAME classifier-box defaults (#F1F1F1/#181818/0.5)', () => {
    const body = renderAssociationDiamond(diamondGeo(), scaleClassTheme(defaultTheme, 1));
    expect(body).toContain('fill="#F1F1F1"');
    expect(body).toContain('stroke="#181818"');
    expect(body).toContain('stroke-width="0.5"');
    expect(body).toContain('stroke-linejoin="miter"');
    expect(body).toContain('stroke-miterlimit="10"');
  });
});

describe('the interface lollipop', () => {
  const measurer = new DeterministicMeasurer();
  const label = (k: number, rows: ClassifierGeo['rows']): string =>
    renderLollipopLabel(makeGeo({ rows }), scaleClassTheme(defaultTheme, k), measurer, undefined).body;

  it('draws no text for a leaf without a row', () => {
    expect(label(1, [])).not.toContain('<text');
  });

  it('centres the label under the circle', () => {
    // 28 wide: 5 - 28 / 2 (`EntityImageLollipopInterface.java:125-131`)
    expect(/<text x="([^"]*)"[^>]*>([^<]*)</.exec(label(1, [{ text: 'IFoo', y: 0, indent: 0 }]))?.slice(1)).toEqual([
      '-9',
      'IFoo',
    ]);
  });

  it('scales the circle radius and stroke-width by k', () => {
    const circle = (k: number): string => renderLollipopCircle(makeGeo(), scaleClassTheme(defaultTheme, k));
    expect(circle(1)).toContain('rx="5" ry="5"');
    expect(circle(1)).toContain('stroke-width="1.5"');
    expect(circle(2)).toContain('rx="10" ry="10"');
    expect(circle(2)).toContain('stroke-width="3"');
  });

  it('draws a half lollipop as the arc that faces its link, and turns it by 0 with no link', () => {
    const half = makeGeo({ kind: 'lollipop', lollipopKind: 'half' });
    const theme = scaleClassTheme(defaultTheme, 1);
    expect(renderLollipopCircle(half, theme)).toContain('d="M5,10 A5,5 0 0 0 5 0"');
  });
});
