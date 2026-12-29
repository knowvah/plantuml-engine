/**
 * `skinparam state…<<X>>` and `arrow…<<X>>`, drawn: upstream strips the stereotype off any key and signs the
 * converted style with it (`FromSkinparamToStyle.java:305-316,409-422`), and a state box and a link read that through
 * their own merged style. The expected attributes are the jar's for these documents (`scripts/oracle-render.sh`);
 * `laferu-31-tice836` and `semala-31-joji042` are the corpus rows. The second half is `parseStyleBlock`'s
 * `stateDiagram { … }` alias.
 */
import { describe, it, expect } from 'vitest';
import { resolveSkinparam, parseStyleBlock } from '../../../src/core/skinparam.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

function drawn(...lines: string[]): string {
  return renderSync(['@startuml', ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
}

/** The box, divider and name of the state `name`. */
function stateOf(svg: string, name: string): string {
  return new RegExp(`<g class="entity" data-qualified-name="${name}".*?</g>`, 's').exec(svg)?.[0] ?? '';
}

describe('skinparam state…<<X>> reaches the state of that stereotype', () => {
  it.each([
    ['stateBorderColor<<foo>> red', /<rect [^>]*stroke:#F00;/],
    ['stateBackgroundColor<<foo>> red', /<rect [^>]*fill="#F00"/],
    ['stateFontColor<<foo>> red', /<text [^>]*fill="#F00"[^>]*>L</],
    ['stateFontSize<<foo>> 30', /<text [^>]*font-size="30"[^>]*>L</],
  ])('skinparam %s', (line, drawnAs) => {
    const svg = drawn(`skinparam ${line}`, 'state L <<foo>>', 'state M <<bar>>');
    expect(stateOf(svg, 'L')).toMatch(drawnAs);
    expect(stateOf(svg, 'M')).toBe(stateOf(drawn(`skinparam ${line}`, 'state L <<foo>>', 'state M'), 'M'));
    expect(stateOf(svg, 'M')).toMatch(/<rect [^>]*fill="#F1F1F1" style="stroke:#181818;/);
  });

  it('wins over the plain border and font colour, even one set after it', () => {
    const svg = drawn(
      'skinparam stateBorderColor<<foo>> red',
      'skinparam stateBorderColor blue',
      'skinparam stateFontColor<<foo>> red',
      'skinparam stateFontColor blue',
      'state L <<foo>>',
      'state M',
    );
    expect(stateOf(svg, 'L')).toMatch(/<rect [^>]*stroke:#F00;[\s\S]*<text [^>]*fill="#F00"[^>]*>L</);
    expect(stateOf(svg, 'M')).toMatch(/<rect [^>]*stroke:#00F;[\s\S]*<text [^>]*fill="#00F"[^>]*>M</);
  });

  it('all four on one stereotype, whatever the case (laferu-31-tice836)', () => {
    const state1 = stateOf(
      drawn(
        'skinparam stateBackgroundColor<<Foo>> red',
        'skinparam stateFontColor<<Foo>> yellow',
        'skinparam stateBorderColor<<Foo>> blue',
        'skinparam stateFontSize<<Foo>> 30',
        'state state1 <<foo>>',
      ),
      'state1',
    );
    expect(state1).toContain('width="101.563" height="50" fill="#F00" style="stroke:#00F;');
    expect(state1).toMatch(/<text [^>]*fill="#FF0" font-size="30" textLength="81.563"[^>]*>state1</);
  });
});

describe('skinparam arrow…<<X>> reaches the link of that stereotype', () => {
  const ARROWS = ['skinparam arrowColor<<foo>> red', 'skinparam arrowFontColor<<foo>> green'];
  it.each(['state', 'component'])('%s links', (kind) => {
    const svg = drawn(...ARROWS, `${kind} A`, `${kind} B`, 'A --> B <<foo>> : go', 'B --> A : back');
    expect(svg).toContain('style="stroke:#F00;stroke-width:1;" fill="none" id="A-to-B"');
    expect(svg).toContain('style="stroke:#181818;stroke-width:1;" fill="none" id="B-to-A"');
    expect(svg).toMatch(/<text [^>]*fill="#008000"[^>]*>go</);
    expect(svg).toMatch(/<text [^>]*fill="#000"[^>]*>back</);
  });
});

describe('resolveSkinparam — state…<<X>> has no theme field of its own (#313)', () => {
  it('files the size and the background in the state bucket, as for any element', () => {
    const { theme, unknown } = resolveSkinparam(
      new Map([
        ['statebackgroundcolor', 'white'],
        ['statebackgroundcolor<<Foo>>', 'red'],
        ['statefontsize<<Foo>>', '30'],
      ]),
      defaultTheme,
    );
    expect(theme.colors.elements?.['state']).toEqual({
      background: 'white',
      backgroundColorByStereo: { foo: 'red' },
      fontSizeByStereo: { foo: 30 },
    });
    expect(unknown).toEqual([]);
  });

  it('leaves the border, the font colour, a size that is no number and the arrow colours unknown', () => {
    const keys = [
      'statebordercolor<<foo>>',
      'statefontcolor<<foo>>',
      'statefontsize<<foo>>',
      'arrowcolor<<foo>>',
      'arrowfontcolor<<foo>>',
    ];
    const { theme, unknown } = resolveSkinparam(new Map(keys.map((key) => [key, 'red'])), defaultTheme);
    expect(unknown).toEqual(keys);
    expect(theme.colors.elements?.['state']).toBeUndefined();
  });
});

/**
 * `core/skinparam.ts#parseStyleBlock`'s bare `stateDiagram { ... }` cascade
 * alias (mission G6 T4). Jar-verified `decede-10-buvu414`: `<style>
 * stateDiagram { RoundCorner 2; Shadowing 0; BackgroundColor cyan; LineColor
 * green; FontColor red } </style>` tints every box's fill/stroke/text AND
 * the transition's own path+arrowhead stroke, while the SAME properties on a
 * bare `state { ... }` selector (no diagram-type wrapper) reach ONLY the
 * element bucket, never the edge (a link's line and head are read off its
 * merged style, `svek/svek-result-edges.ts#edgeInputsOf`). Kept in `tests/unit/state/`
 * per this file's own top doc-comment rationale (a state-scoped test of a
 * `core/skinparam.ts` function).
 */
describe('parseStyleBlock — bare stateDiagram{} cascade alias (mission G6 T4)', () => {
  it('aliases BackgroundColor/LineColor/FontColor into statediagram.state (bordercolor renamed from linecolor)', () => {
    const styleMap = parseStyleBlock(`
      stateDiagram {
        RoundCorner 2
        Shadowing 0
        BackgroundColor cyan
        LineColor green
        FontColor red
      }
    `);
    expect(styleMap.get('statediagram.state')).toEqual(
      new Map([
        ['backgroundcolor', 'cyan'],
        ['bordercolor', 'green'],
        ['fontcolor', 'red'],
      ]),
    );
  });

  it('does not alias RoundCorner/Shadowing (the bucket has no such key)', () => {
    const styleMap = parseStyleBlock(`
      stateDiagram {
        RoundCorner 2
        Shadowing 0
      }
    `);
    expect(styleMap.get('statediagram.state')).toBeUndefined();
    expect(styleMap.get('statediagram.arrow')).toBeUndefined();
  });

  it('does not overwrite an explicit nested state{} selector own BackgroundColor', () => {
    const styleMap = parseStyleBlock(`
      stateDiagram {
        BackgroundColor cyan
        state {
          BackgroundColor yellow
        }
      }
    `);
    expect(styleMap.get('statediagram.state')?.get('backgroundcolor')).toBe('yellow');
  });

  it('fills no arrow selector: a transition reads its own merged style (#313)', () => {
    expect([...parseStyleBlock('stateDiagram {\n LineColor green\n}').keys()]).toEqual([
      'statediagram',
      'statediagram.state',
    ]);
  });

  // Negative case: a bare classDiagram{} block must NOT leak into the
  // state-diagram cascade target — selector "classdiagram" shares no token
  // with the "statediagram" bare-key lookup this alias keys off.
  it('does NOT alias a bare classDiagram{} block into statediagram.state/statediagram.arrow', () => {
    const styleMap = parseStyleBlock(`
      classDiagram {
        BackgroundColor cyan
        LineColor green
      }
    `);
    expect(styleMap.get('statediagram.state')).toBeUndefined();
    expect(styleMap.get('statediagram.arrow')).toBeUndefined();
    expect(styleMap.get('classdiagram')).toEqual(
      new Map([
        ['backgroundcolor', 'cyan'],
        ['linecolor', 'green'],
      ]),
    );
  });

  it('a bare stateDiagram{} block with no color properties produces no alias entries', () => {
    const styleMap = parseStyleBlock(`
      stateDiagram {
        LineThickness 2
      }
    `);
    expect(styleMap.get('statediagram.state')).toBeUndefined();
    expect(styleMap.get('statediagram.arrow')).toBeUndefined();
  });
});
