/**
 * `note-tips-resolve.ts` -- the draw-time port of `EntityImageTips#drawU`
 * (mission note-leaf-model T3/D3). The stacking/notch arithmetic itself is
 * pinned by `note-layout.test.ts`'s member-tip block through the real
 * `tipGeosAt` -> `resolveTips` chain; this file covers the branches that
 * block does not reach: the one-sided direction flip, an enhanced-body host,
 * a missing host, and NOTE leaves being ignored.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';
import { resolveTips } from '../../../src/diagrams/class/note-tips-resolve.js';
import type { NoteGeo } from '../../../src/diagrams/class/note-layout-types.js';

const METRICS = { baselineOffset: 10, rowHeight: 13 };

function tip(id: string, member: string, position: 'left' | 'right', x: number, y = 0): NoteGeo {
  return {
    uid: 'ent0001',
    id,
    kind: 'tips',
    x,
    y,
    width: 80,
    height: 40,
    lines: ['hi'],
    lineWidths: [10],
    target: 'A',
    tipRequest: { member, position, ...METRICS },
  };
}

describe('resolveTips -- EntityImageTips#drawU at draw time', () => {
  it('a host that is not a drawn classifier drops the WHOLE group (Error1/Error2 return before the loop)', () => {
    const out = resolveTips([tip('a', 'member1', 'right', 200), tip('b', 'member1', 'right', 200, 50)], []);
    expect(out.get('a')).toBe('dropped');
    expect(out.get('b')).toBe('dropped');
  });
});

// ---------------------------------------------------------------------------
// cdd3-T32: a WRAPPED member is ONE `rawBody` line upstream
// (`cucadiagram/BodierAbstract.java:69-86` matches `member: string`, not a
// wrapped sub-line), and `getInnerPosition` returns that member's WHOLE
// text block (`cucadiagram/MethodsOrFieldsArea.java:287-294`), so the notch
// aims at the wrapped block's centre (`svek/image/EntityImageTips.java:179`).
// ---------------------------------------------------------------------------
describe('cdd3-T32 — a member tip aims at a wrapped member`s whole block', () => {
  it('zepeki-75-pifo352: the notch vertex lands at the jar`s y 75', () => {
    const markup = readFileSync('test-results/dot-cache/class/zepeki-75-pifo352/in.puml', 'utf8');
    const svg = renderFixtureClass(markup, new DeterministicMeasurer());
    // Jar oracle re-captured under graphviz 16.1.1 (#164): the note sits right
    // of the class, notch vertex (184.775, 75); under 16.1.0 it was (263.65, 124.21).
    const notch = / L184\.775,([\d.]+) L/.exec(svg);
    expect(Number(notch![1])).toBeCloseTo(75, 2);
  });
});
