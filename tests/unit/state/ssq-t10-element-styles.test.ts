/**
 * Feature: the last state readers of the per-diagram cascade read per-element styles (ssq T10, #306).
 *
 * - a border point (`EntityImageStateBorder.java:84-98`) takes its outline from the `state` style's `LineColor` and its
 *   back colour from the entity's BACK colour, else the style's;
 * - the dashed rule between concurrent regions (`ConcurrentStates.java:106-120`) takes the `state` style's `LineColor`;
 * - under a caller theme an unset `HeadColor` follows the resolved line colour, a `.tag` line included
 *   (`Rainbow.java:88-89`).
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const STATE_STYLE = [
  '<style>',
  'stateDiagram {',
  '  state {',
  '    LineColor #FF0000',
  '    BackGroundColor #00FF00',
  '  }',
  '}',
  '</style>',
];

function render(lines: readonly string[], theme?: 'dark'): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), {
    measurer: new DeterministicMeasurer(),
    ...(theme === undefined ? {} : { theme }),
  });
}

describe('border point style', () => {
  const svg = render([...STATE_STYLE, 'state S {', '  state e <<entryPoint>>', '  state x', '}']);

  it('draws the circle with the style outline and back colour', () => {
    expect(svg).toMatch(/<ellipse [^>]*fill="#0F0"[^>]*stroke="#F00"[^>]*stroke-width="1.5"/);
  });

  it('lets the entity colour win the back colour but not the outline', () => {
    const own = render([...STATE_STYLE, 'state S {', '  state e <<entryPoint>> #Blue', '  state x', '}']);
    expect(own).toMatch(/<ellipse [^>]*fill="#00F"[^>]*stroke="#F00"/);
  });
});

describe('concurrent separator style', () => {
  it('takes the state style LineColor', () => {
    const svg = render([...STATE_STYLE, 'state C {', '  state a', '  --', '  state b', '}']);
    expect(svg).toMatch(
      /<line [^>]*stroke="#F00"[^>]*stroke-dasharray="8,10"|stroke:#F00;stroke-width:1.5;stroke-dasharray:8,10/,
    );
  });

  it('keeps the skin line colour without a document style', () => {
    const svg = render(['state C {', '  state a', '  --', '  state b', '}']);
    expect(svg).toMatch(
      /stroke:#181818;stroke-width:1.5;stroke-dasharray:8,10|stroke="#181818"[^>]*stroke-dasharray="8,10"/,
    );
  });
});

describe('arrow head under a caller theme', () => {
  it('follows the line colour a `.tag` style sets', () => {
    const svg = render(
      [
        '<style>',
        '.mystyle {',
        '  linecolor: blue',
        '  linethickness: 3',
        '}',
        '</style>',
        'state n0',
        'state n1',
        'n0 -> n1 <<mystyle>> : label',
      ],
      'dark',
    );
    expect(svg).toMatch(/<polygon [^>]*fill="#00F"[^>]*stroke:#00F;stroke-width:3/);
  });
});
