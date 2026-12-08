/**
 * Unit tests for `renderer-note.ts` (mission G4 S10 — "notes never render").
 * Fixture-level coverage lives in the golden ratchet
 * (`state.golden.ratchet.test.ts`, `labono-83-nega255`/`gedude-95-subi666`/
 * `pexuve-81-suxi717`/`xodazu-26-cube992`) — these tests isolate the two
 * render shapes (`renderStateNoteFreestanding`/`renderStateNoteOpale`) that
 * ratchet only exercises indirectly.
 */
import { describe, it, expect } from 'vitest';
import {
  renderStateNote,
  renderStateNoteFreestanding,
  renderStateNoteOpale,
} from '../../../src/diagrams/state/renderer-note.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { defaultTheme } from '../../../src/core/theme.js';

function baseNoteGeo(overrides: Partial<StateNodeGeo> = {}): StateNodeGeo {
  return {
    id: 'N1',
    kind: 'note',
    display: '',
    x: 10,
    y: 20,
    width: 100,
    height: 30,
    children: [],
    noteLines: [{ text: 'hi there', width: 50 }],
    ...overrides,
  };
}

describe('renderStateNoteFreestanding', () => {
  it('draws the main outline path + an ASYMMETRIC-stroke-width corner path (0.5 main, 1 corner)', () => {
    const markup = renderStateNoteFreestanding(baseNoteGeo(), defaultTheme);
    // main outline: M10,20 L10,50 L110,50 L110,30 L100,20 L10,20 (cornersize=10)
    expect(markup).toContain('M10,20 L10,50 L110,50 L110,30 L100,20 L10,20');
    expect(markup).toContain('stroke-width="0.5"');
    expect(markup).toContain('stroke-width="1"');
    expect(markup).toContain('fill="#FEFFDD"');
    expect(markup).toContain('hi there');
  });

  it('draws one <text> per noteLines entry, stacked by NOTE_FONT_SIZE (13)', () => {
    const geo = baseNoteGeo({
      height: 46,
      noteLines: [
        { text: 'line one', width: 40 },
        { text: 'line two', width: 42 },
      ],
    });
    const markup = renderStateNoteFreestanding(geo, defaultTheme);
    expect(markup).toContain('line one');
    expect(markup).toContain('line two');
    // two distinct y baselines, 13px apart (NOTE_FONT_SIZE).
    const ys = [...markup.matchAll(/y="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(ys[1]! - ys[0]!).toBeCloseTo(13, 5);
  });

  it('mission G4 S12: a #color override replaces BOTH path fills, stroke unchanged', () => {
    const geo = baseNoteGeo({ color: '#red' });
    const markup = renderStateNoteFreestanding(geo, defaultTheme);
    expect(markup).toContain('fill="#F00"');
    expect(markup).not.toContain('fill="#FEFFDD"');
    expect(markup).toContain(`stroke="${defaultTheme.colors.border}"`);
  });
});

describe('renderStateNoteOpale', () => {
  it('draws the SAME stroke-width (0.5) on both the outline and corner paths', () => {
    const geo = baseNoteGeo({
      noteOpale: { direction: 'right', pp1: { x: 0, y: 15 }, pp2: { x: 120, y: 15 } },
    });
    const markup = renderStateNoteOpale(geo, defaultTheme);
    const widths = [...markup.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => m[1]);
    expect(widths).toEqual(['0.5', '0.5']);
    expect(markup).toContain('fill="#FEFFDD"');
  });

  it.each(['left', 'right', 'up', 'down'] as const)(
    'dispatches direction %s to its own opale outline fn',
    (direction) => {
      const geo = baseNoteGeo({ noteOpale: { direction, pp1: { x: 5, y: 5 }, pp2: { x: 50, y: 15 } } });
      expect(() => renderStateNoteOpale(geo, defaultTheme)).not.toThrow();
    },
  );

  it('mission G4 S12: a #color override replaces BOTH path fills', () => {
    const geo = baseNoteGeo({
      color: '#blue',
      noteOpale: { direction: 'right', pp1: { x: 0, y: 15 }, pp2: { x: 120, y: 15 } },
    });
    const markup = renderStateNoteOpale(geo, defaultTheme);
    expect(markup).toContain('fill="#00F"');
    expect(markup).not.toContain('fill="#FEFFDD"');
  });
});

describe('renderStateNote — dispatch', () => {
  it('routes to the opale shape when noteOpale is present', () => {
    const geo = baseNoteGeo({ noteOpale: { direction: 'right', pp1: { x: 0, y: 15 }, pp2: { x: 120, y: 15 } } });
    expect(renderStateNote(geo, defaultTheme)).toBe(renderStateNoteOpale(geo, defaultTheme));
  });

  it('routes to the freestanding shape when noteOpale is absent', () => {
    const geo = baseNoteGeo();
    expect(renderStateNote(geo, defaultTheme)).toBe(renderStateNoteFreestanding(geo, defaultTheme));
  });
});

/**
 * dss T3c sites 10-12: `EntityImageNote.java:100-108` -- fill (inline colour, else the style's
 * BackGroundColor), border (LineColor) and text (FontColor) all come from the `note` signature.
 * Oracle rows `state__flatnote-{bg,line,font}-diag`: `#AAA` fill, `#B00` stroke, `#00B` text.
 */
describe('renderStateNote -- note bucket (dss T3c)', () => {
  const theme = {
    ...defaultTheme,
    colors: {
      ...defaultTheme.colors,
      elements: { note: { background: '#AAAAAA', border: '#BB0000', font: '#0000BB' } },
    },
  };
  const opale = { direction: 'right', pp1: { x: 0, y: 15 }, pp2: { x: 120, y: 15 } } as const;

  it.each([
    ['freestanding', baseNoteGeo()],
    ['opale', baseNoteGeo({ noteOpale: opale })],
  ])('%s: both paths take the bucket fill and stroke, the text its font colour', (_name, geo) => {
    const out = renderStateNote(geo, theme);
    expect(out.split('fill="#AAA"').length - 1).toBeGreaterThanOrEqual(2);
    expect(out.split('stroke="#B00"').length - 1).toBe(2);
    expect(out).toContain('fill="#00B"');
    expect(out).not.toContain('#FEFFDD');
  });

  it('the inline #color still wins the fill, the bucket keeps stroke and text', () => {
    const out = renderStateNote(baseNoteGeo({ color: '#Red' }), theme);
    expect(out).toContain('fill="#F00"');
    expect(out).not.toContain('fill="#AAA"');
    expect(out).toContain('stroke="#B00"');
  });

  it('defaults hold with no bucket: #FEFFDD fill, theme border, black text', () => {
    const out = renderStateNote(baseNoteGeo(), defaultTheme);
    expect(out).toContain('fill="#FEFFDD"');
    expect(out).toContain(`stroke="${defaultTheme.colors.border}"`);
  });
});
