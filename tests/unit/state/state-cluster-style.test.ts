/**
 * ssq T8 (#244): a composite reads its own styles through the entity. Every expectation is a value the jar draws
 * (`scripts/oracle-render.sh` on the same source), asserted on the SVG.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';

type Options = Parameters<typeof renderSync>[1];

function render(lines: readonly string[], options: Options = {}): string {
  const source = ['@startuml', ...lines, '@enduml'].join('\n');
  return renderSync(source, withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), ...options }));
}

const titleOf = (svg: string, text: string): string => new RegExp(`<text[^>]*>${text}<`).exec(svg)?.[0] ?? '';

describe('a composite title and Colors (InnerStateAutonom.java:92-93 vs ClusterHeader.java:135-146)', () => {
  const COLORED = ['state C <<#gold;line:red;text:blue>> {', 'state D', '}'];

  it('an autonom group draws its title without the entity text colour', () => {
    expect(titleOf(render(COLORED), 'C')).toContain('fill="#000"');
  });

  it('a group a link crosses draws its title in the entity text colour', () => {
    expect(titleOf(render([...COLORED, 'state X', 'X --> D']), 'C')).toContain('fill="#00F"');
  });

  it('both zones take the entity BACK colour and the outline its LINE colour', () => {
    const svg = render(COLORED);
    expect(svg).toContain('fill="#FFD700"');
    expect(svg).toMatch(/<rect x="7" y="7"[^>]*stroke="#F00"/);
  });
});

describe('a composite title and description fonts (Entity.java:614-625)', () => {
  const STYLED = [
    '<style>',
    'stateDiagram {',
    'name {',
    'FontSize 12',
    '}',
    'description {',
    'FontSize 20',
    '}',
    '}',
    '</style>',
    'state C {',
    'state D',
    '}',
    'C : body',
  ];

  it('measures and draws the title in the name zone and the description in the description zone', () => {
    const svg = render(STYLED);
    expect(titleOf(svg, 'C')).toContain('font-size="12"');
    expect(titleOf(svg, 'body')).toContain('font-size="20"');
  });
});

describe('a caller theme keeps its reach on a composite (ssq D4)', () => {
  it('answers a caller element bucket where the style value is the untouched default', () => {
    const theme = {
      colors: { elements: { state: { background: '#ABCDEF' } } },
    } as unknown as NonNullable<NonNullable<Options>['theme']>;
    const svg = render(['state C {', 'state D', '}'], { theme });
    expect(svg).toMatch(/<path d="M19.5,7[^>]*fill="#ABCDEF"/);
  });
});
