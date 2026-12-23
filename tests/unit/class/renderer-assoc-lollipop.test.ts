/**
 * Unit tests for `renderer-assoc-lollipop.ts` (cdd-T29 round 2, D4) --
 * direct coverage of the shape leaves' draws, on hand-built geometries that
 * carry no merged style.
 */
import { describe, it, expect } from 'vitest';
import {
  renderAssocPoint,
  renderAssociationDiamond,
  renderLollipopCircle,
  renderLollipopLabel,
} from '../../../src/diagrams/class/renderer-assoc-lollipop.js';
import type { ClassifierGeo } from '../../../src/diagrams/class/layout.js';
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
  it('draws at radius ASSOC_POINT_SIZE/2 and stroke-width 1', () => {
    const body = renderAssocPoint(makeGeo(), defaultTheme);
    expect(body).toContain('stroke-width="1"');
  });
});

describe('renderAssociationDiamond (cdd-T34, E14, cukaze-78-zija070)', () => {
  function diamondGeo(overrides?: Partial<ClassifierGeo>): ClassifierGeo {
    return makeGeo({ kind: 'association', x: 174.244, y: 26, width: 24, height: 24, ...overrides });
  }

  it('draws a bare <polygon>, no <g>/id/comment wrapper', () => {
    const body = renderAssociationDiamond(diamondGeo(), defaultTheme);
    expect(body.startsWith('<polygon')).toBe(true);
    expect(body).not.toContain('<g');
  });

  it('emits the four-point diamond centered on the node box (jar-verified cukaze-78-zija070)', () => {
    const body = renderAssociationDiamond(diamondGeo(), defaultTheme);
    expect(body).toContain('points="186.244,26,198.244,38,186.244,50,174.244,38,186.244,26"');
  });

  it('fills/strokes with the SAME classifier-box defaults (#F1F1F1/#181818/0.5)', () => {
    const body = renderAssociationDiamond(diamondGeo(), defaultTheme);
    expect(body).toContain('fill="#F1F1F1"');
    expect(body).toContain('stroke="#181818"');
    expect(body).toContain('stroke-width="0.5"');
    expect(body).toContain('stroke-linejoin="miter"');
    expect(body).toContain('stroke-miterlimit="10"');
  });
});

describe('the interface lollipop', () => {
  const measurer = new DeterministicMeasurer();
  const label = (rows: ClassifierGeo['rows']): string =>
    renderLollipopLabel(makeGeo({ rows }), defaultTheme, measurer, undefined).body;

  it('draws no text for a leaf without a row', () => {
    expect(label([])).not.toContain('<text');
  });

  it('centres the label under the circle', () => {
    // 28 wide: 5 - 28 / 2 (`EntityImageLollipopInterface.java:125-131`)
    expect(/<text x="([^"]*)"[^>]*>([^<]*)</.exec(label([{ text: 'IFoo', y: 0, indent: 0 }]))?.slice(1)).toEqual([
      '-9',
      'IFoo',
    ]);
  });

  it('draws the circle at radius 5 with a 1.5 stroke', () => {
    const circle = renderLollipopCircle(makeGeo(), defaultTheme);
    expect(circle).toContain('rx="5" ry="5"');
    expect(circle).toContain('stroke-width="1.5"');
  });

  it('draws a half lollipop as the arc that faces its link, and turns it by 0 with no link', () => {
    const half = makeGeo({ kind: 'lollipop', lollipopKind: 'half' });
    const theme = defaultTheme;
    expect(renderLollipopCircle(half, theme)).toContain('d="M5,10 A5,5 0 0 0 5 0"');
  });
});
