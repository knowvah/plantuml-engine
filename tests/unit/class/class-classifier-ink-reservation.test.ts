/**
 * cdd2-T17 (Q-11) — the `UEmpty` reservations `LimitFinder` sees inside an
 * `EntityImageClass` (`src/diagrams/class/class-classifier-ink-reservation.ts`).
 *
 * Canvas expectations are the jar's, read off each fixture's cached `in.svg`
 * (`test-results/dot-cache/class/<slug>/in.svg`); markup is inlined.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

function svgWidth(body: string[]): string | undefined {
  const svg = renderSync(['@startuml', ...body, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  return /<svg[^>]*\bwidth="([^"]+)"/.exec(svg)?.[1];
}

function svgHeight(body: string[]): string | undefined {
  const svg = renderSync(['@startuml', ...body, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  return /<svg[^>]*\bheight="([^"]+)"/.exec(svg)?.[1];
}

describe('Q-11: a widened class box is bounded by its rect corner x + w - 1', () => {
  // `getKalWidth() * 1.3` (`EntityImageClass.java:113`) leaves the header
  // spare width; the name's `UEmpty` ends at x + w - h1.
  it('goloxu-09-nero458: jar width 238', () => {
    const body = [
      'class top',
      'class class2',
      'class class3',
      '',
      'top [Qualifier2] -- [Qualifier2] class2',
      'top [Qualifier3] -- [Qualifier3] class3',
    ];
    expect(svgWidth(body)).toBe('238px');
  });

  it(
    'jubobo-22-fapu993: `hide members` -> body TextBlockUtils.empty(0,0) ' +
      '(BodierLikeClassOrObject.java:249-250), jar canvas 233x153',
    () => {
      const body = [
        'class Dummy1 {',
        '  +thisIsALongmethod1()',
        '  +anotherMetheod()',
        '',
        '  +String a1',
        '  +Date d;',
        '}',
        '',
        'class Dummy2 <<even>> {',
        '  +String a1',
        '  +Date d;',
        '}',
        '',
        'class Dummy3 {',
        '  +thisIsALongmethod1()',
        '  +anotherMetheod()',
        '}',
        '',
        'class Dummy4 <<even>>',
        '',
        'hide members',
      ];
      expect(svgWidth(body)).toBe('233px');
      expect(svgHeight(body)).toBe('153px');
    },
  );

  it('rilali-81-gifu188: jar width 372', () => {
    const body = ['class top', 'class class2', 'class class3', 'class class4', ''];
    for (const n of [2, 3, 4]) body.push(`top [Qualifier${n}] -- [Qualifier${n}] class${n}`);
    expect(svgWidth(body)).toBe('372px');
  });

  it('xoxega-30-vuju324: jar width 388', () => {
    const body = ['class top', 'class class2', 'class class3', 'class class4', ''];
    for (const n of [2, 3, 4]) body.push(`top [long Qualifier${n}] -- [Qualifier${n}] class${n}`);
    expect(svgWidth(body)).toBe('388px');
  });
});
