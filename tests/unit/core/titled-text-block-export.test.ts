/**
 * The root attributes of an export through `titled-text-block-export.ts`, read off the jar's drawing of the same
 * source: the conformance comparator allows a root `width` a tolerance, and these are exact.
 */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { SvekResult } from '../../../src/core/svek/SvekResult.js';
import { renderSync } from '../../../src/index.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/class-scale-export/engines');

/** The root's `style`, `width`, `height` and `viewBox`, as written. */
function rootSizeOf(svg: string): string[] {
  const root = /<svg [^>]*>/.exec(svg)![0];
  return ['style', 'width', 'height', 'viewBox'].map((name) => new RegExp(` ${name}="[^"]*"`).exec(root)?.[0] ?? '');
}

function ours(row: string): string {
  const source = readFileSync(join(FIXTURES, `${row}.puml`), 'utf8');
  return renderSync(
    source,
    withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename: 'in.puml' }),
  );
}

describe('exportTitledTextBlock, the root of a scaled document', () => {
  // `finalizeRootAttributes`: `style` and `viewBox` take `(int) (maxX * scale)`, `width` and `height` take
  // `format(maxX)` (`SvgGraphics.java:845-858`).
  it.each([
    'state-scale',
    'state-scale-truncated',
    'chen-scale',
    'legacy-activity-scale',
    'state-border-title-scale',
    'chen-border-title-scale',
  ])('%s: width and height are untruncated, style and viewBox truncated', (row) => {
    const jar = rootSizeOf(readFileSync(join(FIXTURES, `${row}.svg`), 'utf8'));
    expect(jar[1]).not.toBe('');
    expect(rootSizeOf(ours(row))).toEqual(jar);
  });
});

/** How often `source` has its block drawn, on any graphic, the one that measures ink included. */
function walksOf(...lines: string[]): number {
  const drawU = vi.spyOn(SvekResult.prototype, 'drawU');
  try {
    renderSync(['@startuml', ...lines, 'state A', 'state B', 'A --> B', '@enduml'].join('\n'), {
      measurer: new DeterministicMeasurer(),
    });
    return drawU.mock.calls.length;
  } finally {
    drawU.mockRestore();
  }
}

describe('exportTitledTextBlock, the walks of the block', () => {
  const STACKED = ['title T', 'header H', 'footer F', 'caption C', 'legend', 'L', 'end legend'];

  // A cluster is refitted onto its border points on every walk and each refit moves it (`svek/Cluster.java:342`,
  // `svek/FrontierCalculator.java:154-167`), so the walks are counted, not only their result.
  it.each([
    ['no page part', [], 1],
    ['a title', ['title T'], 1],
    ['every stacked part', STACKED, 1],
    ['a scale under a title', ['scale 2', 'title T'], 1],
  ])('draws the block once with %s', (_name, lines, walks) => {
    // `textBlock.drawU(ug)` (`TextBlockExporter.java:288`); its dimension is the pass's own ink walk, kept
    // (`svek/SvekResult.java:127-131`).
    expect(walksOf(...lines)).toBe(walks);
  });

  it.each([
    ['a mainframe', ['mainframe M'], 4],
    ['a mainframe under every stacked part', ['mainframe M', ...STACKED], 4],
  ])('walks the block for the width, the height and the delta of %s, then draws it', (_name, lines, walks) => {
    // `BigFrame#computeWidth` and `#computeHeight` (`BigFrame.java:80, 88`), `computeDelta`
    // (`DiagramChromeFactory.java:337`), then `original.drawU` (`:305`).
    expect(walksOf(...lines)).toBe(walks);
  });
});
