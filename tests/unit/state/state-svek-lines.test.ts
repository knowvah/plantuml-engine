/**
 * `state-svek-lines.ts`: a state pass's lines read back from the core driver, moved and drawn by core `drawEdges`.
 * The lines come from a real flat layout, so each assertion reads the same `FlatSvekLines` the renderer draws.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import {
  drawFlatLines,
  drawPassCluster,
  flatLinesInk,
  flatLinesOf,
  shiftFlatLines,
  type FlatSvekLines,
} from '../../../src/diagrams/state/state-svek-lines.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

const FLAT = '@startuml\nstate A\nstate B\nA --> B : go\n@enduml';
const NO_LINES = '@startuml\nstate A\nstate B\n@enduml';
/** `B --> A` crosses into `P`, so `P` stays a cluster of the root pass rather than an autarkic leaf. */
const COMPOSITE = '@startuml\nstate P {\n  state A\n}\nB --> A\n@enduml';
/** {@link COMPOSITE} under `!pragma kermor`, its group carrying a top note (`Entity.java:139-144`). */
const KERMOR = '@startuml\n!pragma kermor true\nstate P {\n  state A\n}\nB --> A\nnote top of P : above\n@enduml';
const DX = 7;
const DY = 11;
const paint = () => ({ measurer: new DeterministicMeasurer(), shadow: { used: false } });
const URL = { url: 'http://example.com/a', tooltip: 'tip' };

function rootLines(source: string): FlatSvekLines {
  const cap = captureStateLayout(source)!;
  const geo = layoutState(cap.ast, cap.theme, new DeterministicMeasurer());
  return geo.flatLines!;
}

describe('state svek lines', () => {
  it('shiftFlatLines adds the move to the lines and keeps everything else', () => {
    const lines = rootLines(FLAT);
    const moved = shiftFlatLines(shiftFlatLines(lines, DX, DY), DX, DY);
    expect([moved.dx - lines.dx, moved.dy - lines.dy]).toEqual([2 * DX, 2 * DY]);
    expect(moved.bibliotekon).toBe(lines.bibliotekon);
    expect(moved.inputs).toBe(lines.inputs);
  });

  it('flatLinesInk moves the svek-frame ink by the lines own move', () => {
    const lines = rootLines(FLAT);
    const ink = lines.ink!;
    expect(flatLinesInk(shiftFlatLines(lines, DX, DY))).toEqual({
      minX: ink.minX + lines.dx + DX,
      minY: ink.minY + lines.dy + DY,
      maxX: ink.maxX + lines.dx + DX,
      maxY: ink.maxY + lines.dy + DY,
    });
  });

  it('flatLinesOf records a non-zero frame correction only', () => {
    const lines = rootLines(FLAT);
    const corrected = flatLinesOf(lines.bibliotekon, lines.inputs, new DeterministicMeasurer(), lines, 3);
    expect(corrected.frameCorrection).toBe(3);
    expect(corrected.ink).toEqual(lines.ink);
  });

  it('lines that draw nothing measure no ink, rather than the origin LimitFinder reports for an empty walk', () => {
    const lines = rootLines(NO_LINES);
    expect(lines.ink).toBeUndefined();
    expect(flatLinesInk(shiftFlatLines(lines, DX, DY))).toBeUndefined();
  });

  it('drawFlatLines draws the label, wrapped in the open link only when one is given', () => {
    const lines = rootLines(FLAT);
    const plain = drawFlatLines(lines, paint());
    const linked = drawFlatLines(lines, paint(), URL);
    expect(plain).toContain('>go</text>');
    expect(plain).not.toContain('<a ');
    expect(linked).toContain('>go</text>');
    expect(linked).toContain(`href="${URL.url}"`);
  });

  it('drawPassCluster draws the cluster through core: its comment, its group and the rounded container', () => {
    const lines = rootLines(COMPOSITE);
    const [cluster] = lines.bibliotekon.allCluster();
    const drawn = drawPassCluster(lines, cluster!, paint());
    expect(drawn.startsWith('<!--cluster P--><g class="cluster" data-qualified-name="P" id="ent')).toBe(true);
    expect(drawn).toContain(' rx="12.5" ry="12.5"/>');
    expect(drawn).toMatch(/<text [^>]*>P<\/text><\/g>$/);
    expect(drawn).not.toContain('<a ');
  });

  it('drawPassCluster draws where the pass is drawn', () => {
    const lines = rootLines(COMPOSITE);
    const [cluster] = lines.bibliotekon.allCluster();
    const xOf = (svg: string): number => Number(/<text[^>]* x="([\d.]+)"/.exec(svg)![1]);
    const yOf = (svg: string): number => Number(/<text[^>]* y="([\d.]+)"/.exec(svg)![1]);
    const drawn = drawPassCluster(lines, cluster!, paint());
    const moved = drawPassCluster(shiftFlatLines(lines, DX, DY), cluster!, paint());
    expect(xOf(moved) - xOf(drawn)).toBeCloseTo(DX, 6);
    expect(yOf(moved) - yOf(drawn)).toBeCloseTo(DY, 6);
  });

  it('drawPassCluster wraps the cluster in the open link when one is given', () => {
    const lines = rootLines(COMPOSITE);
    const [cluster] = lines.bibliotekon.allCluster();
    const linked = drawPassCluster(lines, cluster!, paint(), URL);
    expect(linked).toContain(`href="${URL.url}"`);
    expect(linked).toContain('<g class="cluster" data-qualified-name="P"');
  });

  it('drawPassCluster draws a kermor cluster note before the cluster, where the pass is drawn', () => {
    const lines = rootLines(KERMOR);
    const [cluster] = lines.bibliotekon.allCluster();
    const drawn = drawPassCluster(lines, cluster!, paint());
    const moved = drawPassCluster(shiftFlatLines(lines, DX, 0), cluster!, paint());
    expect(drawn).toContain('>above</text>');
    expect(drawn.indexOf('>above</text>')).toBeLessThan(drawn.indexOf('<!--cluster P-->'));
    const xOf = (svg: string): number => Number(/<text[^>]* x="([\d.]+)"/.exec(svg)![1]);
    expect(xOf(moved) - xOf(drawn)).toBeCloseTo(DX, 6);
  });
});
