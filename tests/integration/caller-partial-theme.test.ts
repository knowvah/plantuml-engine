/** `RenderOptions.theme` as a `Partial<Theme>` (#312): below the document's own styling, and reaching every engine. */
import { describe, expect, it, vi } from 'vitest';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import type { ThemeOverride } from '../../src/core/theme.js';
import { render, renderAll, renderPages, renderPagesSync, renderSync, type RenderOptions } from '../../src/index.js';
import { linesOf } from '../helpers/theme-config-probe.js';

const BORDER = '#A1B2C3';
const DOCUMENTS = {
  class: ['@startuml', 'class A', '@enduml'],
  state: ['@startuml', 'state A', '@enduml'],
  activity: ['@startuml', 'start', ':a;', '@enduml'],
  description: ['@startuml', '[A]', '@enduml'],
  sequence: ['@startuml', 'A -> B', '@enduml'],
  mindmap: ['@startmindmap', '* A', '@endmindmap'],
} as const;
type Engine = keyof typeof DOCUMENTS;

// Code review: a theme of only some colours is wider than the published type. Every fixture here is checked as a
// `ThemeOverride` before this cast, but for the ones of an untyped caller.
const optionOf = (theme: ThemeOverride): NonNullable<RenderOptions['theme']> =>
  theme as RenderOptions['theme'] & object;
/** Lines written in the source shift the line numbers a class carries; config lines do not. */
const withoutLineNumbers = (svg: string): string => svg.replace(/ (?:codeLine|data-source-line)="\d+"/gu, '');

function draw(lines: readonly string[], theme: ThemeOverride | undefined, options: RenderOptions = {}): string {
  const caller = theme === undefined ? {} : { theme: optionOf(theme) };
  return renderSync(lines.join('\n'), { measurer: new DeterministicMeasurer(), ...options, ...caller });
}

const withLines = (engine: Engine, ...lines: readonly string[]): readonly string[] => [
  DOCUMENTS[engine][0],
  ...lines,
  ...DOCUMENTS[engine].slice(1),
];

describe('a caller colour where the document sets none', () => {
  const engines = Object.keys(DOCUMENTS) as Engine[];
  it.each(engines.flatMap((engine) => [[engine, "' light"] as const, [engine, 'skinparam mode dark'] as const]))(
    '%s, %s: colors.border is the stroke',
    (engine, mode) => {
      const source = withLines(engine, mode);
      expect(draw(source, undefined)).not.toContain(BORDER);
      expect(draw(source, { colors: { border: BORDER } })).toMatch(new RegExp(`stroke(?::|=")${BORDER}`, 'u'));
    },
  );
});

describe('the document wins', () => {
  const caller = { colors: { graph: { classBackground: '#A1B2C3' } } };

  it('its skinparam over the caller field of the same key', () => {
    const svg = draw(withLines('class', 'skinparam classBackgroundColor #C3B2A1'), caller);
    expect(svg).toContain('fill="#C3B2A1"');
    expect(svg).not.toContain('#A1B2C3');
    expect(draw(DOCUMENTS.class, caller)).toContain('fill="#A1B2C3"');
  });

  it('its <style> over a caller element', () => {
    const elements = { component: { background: '#A1B2C3' } };
    const style = ['<style>', 'component { BackGroundColor #C3B2A1 }', '</style>'];
    expect(draw(withLines('description', ...style), { colors: { elements } })).toContain('fill="#C3B2A1"');
    expect(draw(DOCUMENTS.description, { colors: { elements } })).toContain('fill="#A1B2C3"');
  });
});

describe('what no declaration can express', () => {
  /** The left edge of each lifeline. */
  const lifelines = (svg: string): number[] =>
    [...svg.matchAll(/<line x1="([^"]*)" y1="39"/gu)].map((match) => Number(match[1]));

  it('sequence.participantGap still sets the gap', () => {
    const gapOf = (participantGap: number): number => {
      const [a, b] = lifelines(draw(DOCUMENTS.sequence, { sequence: { participantGap } }));
      return b! - a!;
    };
    expect(gapOf(87) - gapOf(77)).toBeCloseTo(10, 3);
  });

  it('an empty theme changes nothing', () => {
    for (const lines of Object.values(DOCUMENTS)) expect(draw(lines, {})).toBe(draw(lines, undefined));
  });

  it('renderPages draws it on every page', async () => {
    const lines = ['@startuml', 'A -> B', 'newpage', 'B -> A', '@enduml'];
    const pages = await renderPages(lines.join('\n'), { theme: optionOf({ colors: { border: BORDER } }) });
    expect(pages.map((svg) => svg.includes(BORDER))).toEqual([true, true]);
  });

  it.each([
    ['class', ['class A', 'newpage', 'class B']],
    ['description', ['[A]', 'newpage', '[B]']],
  ])('a newpage of %s starts a diagram without the lines, as with the lines written', (_name, body) => {
    // `newpage` makes a diagram from the factory (`CommandNewpage.java:68-73`); the jar's SVG is page 1 alone, in
    // #A1B2C3 (`-config`).
    const theme = { colors: { elements: { class: { background: '#A1B2C3' }, component: { background: '#A1B2C3' } } } };
    const options = { measurer: new DeterministicMeasurer() };
    const pagesOf = (lines: readonly string[], more: RenderOptions = {}) =>
      renderPagesSync(['@startuml', ...lines, ...body, '@enduml'].join('\n'), { ...options, ...more });
    const themed = pagesOf([], { theme: optionOf(theme) });
    expect(themed[0]).toContain('fill="#A1B2C3"');
    expect(themed.map(withoutLineNumbers)).toEqual(pagesOf(linesOf(theme)).map(withoutLineNumbers));
    expect(themed.slice(1)).toEqual(pagesOf([]).slice(1));
  });

  it("a link keeps its own colour over the caller's arrow", () => {
    const lines = ['@startuml', 'state A', 'state B', 'state C', 'A --> B', 'B -[#FF0000]-> C', '@enduml'];
    const svg = draw(lines, { colors: { arrow: '#00AA00' } });
    const strokes = [...svg.matchAll(/<path[^>]*?style="stroke:(#[0-9A-F]+)/gu)].map((match) => match[1]);
    expect(strokes).toEqual(['#0A0', '#F00']);
  });

  it('a value that would leave its line is dropped with one warning, once for the render', () => {
    const onWarning = vi.fn();
    const svg = draw(DOCUMENTS.class, { fontFamily: 'x\n!include y' }, { onWarning });
    expect(svg).toBe(draw(DOCUMENTS.class, undefined));
    expect(onWarning.mock.calls).toEqual([
      ["theme: 'fontFamily' is ignored, its value cannot be written as a skinparam or style value"],
    ]);
  });
});

describe('what reaches onWarning', () => {
  const refused = optionOf({ fontFamily: 'x\n!include y' });
  const source = DOCUMENTS.class.join('\n');
  const warningsOf = async (draws: (options: RenderOptions) => Promise<unknown>): Promise<number> => {
    const onWarning = vi.fn();
    await draws({ theme: refused, onWarning });
    return onWarning.mock.calls.length;
  };

  it('a refused value, once for each call', async () => {
    expect(await warningsOf((options) => render(source, options))).toBe(1);
    expect(await warningsOf((options) => renderPages(source, options))).toBe(1);
    expect(await warningsOf((options) => renderAll(`${source}\n${source}`, options))).toBe(1);
  });

  it('a refused value, also when an include fails', async () => {
    const failing = ['@startuml', '!include nosuch.puml', '@enduml'].join('\n');
    const fetcher = (): Promise<never> => Promise.reject(new Error('no such file'));
    expect(await warningsOf((options) => render(failing, { ...options, fetcher }))).toBe(1);
    expect(await warningsOf((options) => renderPages(failing, { ...options, fetcher }))).toBe(1);
    expect(await warningsOf((options) => renderAll(failing, { ...options, fetcher }))).toBe(1);
    expect(await warningsOf((options) => Promise.resolve(renderSync(failing, options)))).toBe(1);
  });

  it('a refused value, also when no block closes', async () => {
    expect(await warningsOf((options) => render('hello', options))).toBe(1);
    expect(await warningsOf((options) => renderAll('hello', options))).toBe(1);
  });

  it('a gap that is no number, which is not applied', () => {
    const onWarning = vi.fn();
    const theme = { sequence: { participantGap: 'abc' } } as unknown as ThemeOverride;
    expect(draw(DOCUMENTS.sequence, theme, { onWarning })).toBe(draw(DOCUMENTS.sequence, undefined));
    expect(onWarning.mock.calls).toEqual([["theme: 'sequence.participantGap' is ignored, its value is no number"]]);
  });

  it('a callback that throws fails each block of renderAll on its own', async () => {
    const onWarning = (): never => {
      throw new Error('from the callback');
    };
    const pages = await renderAll(`${source}\n${source}`, { theme: refused, onWarning });
    expect(pages.map((svg) => svg.includes('from the callback'))).toEqual([true, true]);
  });
});

describe('an error page under a theme', () => {
  it('lists the lines of the theme after a syntax error, at the line number of the source', () => {
    // As the jar's page with `-config`: `[From x.puml (line 3) ]`, then the source it read.
    const svg = draw(['@startuml', 'class A', 'foo bar baz', '@enduml'], {
      colors: { graph: { classBackground: BORDER } },
    });
    const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/gu)].map((match) => match[1]);
    expect(texts.slice(1)).toEqual([
      '[From string (line 3) ]',
      '\u00a0',
      '@startuml',
      `skinparam classBackgroundColor ${BORDER}`,
      'class A',
      'foo bar baz',
      'Syntax Error? (Assumed diagram type: class)',
    ]);
  });

  it('lists the source as written when an include fails, from renderAll as from render', async () => {
    const source = ['@startuml', '!include nosuch.puml', '@enduml'].join('\n');
    const theme = optionOf({ colors: { border: BORDER } });
    const fetcher = (): Promise<never> => Promise.reject(new Error('no such file'));
    const [page] = await renderAll(source, { theme, fetcher });
    expect(page).toBe(await render(source, { theme, fetcher }));
    expect(page).toContain('nosuch.puml');
    expect(page).not.toContain(BORDER);
  });
});
