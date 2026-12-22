/**
 * csq T14: a state's text takes the `FontStyle` of its merged style, and every state shape its style's `Shadowing`
 * (`EntityImageState.java:80-130`, `CircleStart.java:80-100`, `CircleEnd.java:75-112`). Each expected value is the
 * jar's, from the `tests/fixtures/class-style/` oracles named in the titles.
 */
import { describe, expect, it } from 'vitest';
import { render, style, uml } from '../../helpers/class-style.js';
import { rawTagsOf as tags, rawAttrs as attrs } from '../../helpers/svg-tags.js';

const documentSize = (svg: string): (string | undefined)[] => attrs(tags(svg, 'svg')[0], 'width', 'height');
/** `[text, weight, style]` of each run, in drawing order. */
const faces = (svg: string): (string | undefined)[][] =>
  [...svg.matchAll(/(<text [^>]*>)([^<]*)</g)].map((m) => [m[2], ...attrs(m[1], 'font-weight', 'font-style')]);
const shadowed = (svg: string, name: string): boolean[] => tags(svg, name).map((tag) => tag.includes('filter='));

const BOLD = '700';

describe('font style', () => {
  it('a creole table takes the zone face too, its header bold besides', () => {
    const css = style('stateDiagram {', ' state { FontStyle italic }', '}');
    const svg = render(uml(...css, 'state S', 'S : |= h |= k |', 'S : | 1 | 2 |'));
    expect(faces(svg)).toEqual([
      ['S', undefined, 'italic'],
      ['h', BOLD, 'italic'],
      ['k', BOLD, 'italic'],
      ['1', undefined, 'italic'],
      ['2', undefined, 'italic'],
    ]);
  });

  it('p_state_font: a later root FontStyle reaches every state, and widens it', () => {
    const states = ['state S1 : some text', 'state S2 {', ' state S3', ' S3 --> S4', '}', 'S1 --> S2'];
    const more = ['S2 : body text', 'state S5 <<sdlreceive>>', 'S1 --> S5'];
    const svg = render(uml(...states, ...more, ...style('root {', ' FontStyle bold', '}')));
    expect(documentSize(svg)).toEqual(['216px', '335px']);
    const runs = faces(svg);
    expect(runs.map(([, weight]) => weight)).toEqual(runs.map(() => BOLD));
    expect(runs.map(([text]) => text?.replace(/\u00a0/g, ' ')).sort()).toEqual(
      ['S1', 'S2', 'S3', 'S4', 'S5', 'body text', 'some text'].sort(),
    );
  });

  it('p_state_font_zones: name and description each read their own zone, and creole adds to it', () => {
    const css = style(
      'state {',
      ' name {',
      '  FontStyle italic',
      ' }',
      ' description {',
      '  FontStyle bold',
      ' }',
      '}',
    );
    const svg = render(uml(...css, 'state S1 : some **bold** //text//'));
    expect(faces(svg).filter(([text]) => text !== '\u00a0')).toEqual([
      ['S1', undefined, 'italic'],
      ['some', BOLD, undefined],
      ['bold', BOLD, undefined],
      ['text', BOLD, 'italic'],
    ]);
  });
});

describe('shadow', () => {
  it('p_state_circle_shadow: each circle reads its own signature, inside a composite too', () => {
    const css = style('circle {', ' start {', '  Shadowing 5', ' }', ' end {', '  Shadowing 9', ' }', '}');
    const composite = ['state S2 {', ' [*] --> S3', ' S3 --> [*]', '}'];
    const svg = render(uml(...css, '[*] --> S1', ...composite, 'S1 --> S2', 'S2 --> [*]'));
    expect(documentSize(svg)).toEqual(['111px', '540px']);
    // Start, then the end's ring and its disc, which has none.
    expect(shadowed(svg, 'ellipse')).toEqual([true, true, false, true, true, false]);
    expect(shadowed(svg, 'rect')).toEqual([false, false, false]);
  });

  it('p_state_shadow: a state style shadows boxes and composites, not circles', () => {
    const css = style('state {', ' Shadowing 4', '}');
    const svg = render(uml(...css, '[*] --> S1', 'state S2 {', ' state S3', '}', 'S1 --> S2', 'S2 --> [*]'));
    expect(documentSize(svg)).toEqual(['122px', '399px']);
    // The composite's frame, its border on top, then the two leaves.
    expect(shadowed(svg, 'rect')).toEqual([true, false, true, true]);
    expect(shadowed(svg, 'ellipse')).toEqual([false, false, false]);
  });

  it('p_state_sdl_shadow: the frame of a received signal is shadowed, its notch is not', () => {
    const css = style('state {', ' Shadowing 7', '}');
    const svg = render(uml(...css, 'state S5 <<sdlreceive>>', 'state S1', 'S1 --> S5'));
    expect(documentSize(svg)).toEqual(['104px', '189px']);
    expect(shadowed(svg, 'rect')).toEqual([true, true]);
    expect(shadowed(svg, 'path')).toEqual([false, false]);
  });

  it('p_state_choice_big: a shadowed diamond widens the canvas, not the layout', () => {
    const css = style('activityDiagram {', ' activity {', '  diamond {', '   Shadowing 25', '  }', ' }', '}');
    const svg = render(uml(...css, 'state c <<choice>>', 'state S1', 'S1 -> c'));
    expect(documentSize(svg)).toEqual(['167px', '95px']);
    expect(shadowed(svg, 'polygon')).toEqual([true, false]);
  });

  it('p_state_shadow_json: a json leaf and a map read their own styles', () => {
    const body = ['state S1', 'json J {', ' "a": "b"', '}', 'map M {', ' a => b', '}', 'state e <<end>>', 'S1 --> e'];
    const svg = render(uml('skinparam shadowing true', ...body));
    expect(documentSize(svg)).toEqual(['246px', '159px']);
    expect(shadowed(svg, 'rect')).toEqual([true, true, true]);
  });
});
