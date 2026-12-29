/**
 * csq T10: a description, circle, usecase, port or state leaf of a class diagram reads its own merged styles
 * (`EntityImageDescription.java:115-175`, `AbstractEntityImageBorder.java:61-82`, `EntityImageStateCommon.java:63-115`,
 * `EntityImageState2.java:80-90`). Each expected value is the jar's, from the `tests/fixtures/class-style/` oracles named
 * in the titles.
 */
import { describe, expect, it } from 'vitest';
import type { RenderOptions } from '../../../src/index.js';
import {
  partialTheme,
  render as renderSource,
  renderFixture as render,
  style,
  uml,
} from '../../helpers/class-style.js';

/** The `<g class="entity">` of the element `name`. */
function entity(svg: string, name: string): string {
  const found = new RegExp(`<g class="entity" data-qualified-name="${name}".*?</g>`).exec(svg)?.[0];
  if (found === undefined) throw new Error(`no entity ${name}`);
  return found;
}
/** `names` of the first `<tag>` of `group`; `style` splits into its declarations. */
function attrs(group: string, tag: string, ...names: string[]): (string | undefined)[] {
  const open = new RegExp(`<${tag} [^>]*>`).exec(group)?.[0] ?? '';
  return names.map((name) => new RegExp(` ${name}="([^"]*)"`).exec(open)?.[1]);
}

const BOX = ['width', 'height', 'fill', 'style', 'rx'];
const TEXT = ['x', 'fill', 'font-size', 'font-weight', 'font-style', 'font-family'];

describe('description leaves', () => {
  it('p_desc_kinds: each symbol reads its own style', () => {
    const svg = render('p_desc_kinds');
    const comp = entity(svg, 'Comp');
    expect(attrs(comp, 'rect', ...BOX)).toEqual(['77.362', '44', '#F1F1F1', 'stroke:#181818;stroke-width:0.5;', '6']);
    expect(attrs(comp, 'text', ...TEXT)).toEqual(['296.35', '#000', '14', '700', undefined, undefined]);
    const biz = entity(svg, 'Biz');
    expect(attrs(biz, 'ellipse', 'style')).toEqual(['stroke:#F00;stroke-width:0.5;']);
    expect(attrs(biz, 'text', ...TEXT)).toEqual(['144.486', '#00F', '18', undefined, undefined, undefined]);
    const usecase = entity(svg, 'Uc');
    expect(attrs(usecase, 'ellipse', 'rx', 'fill', 'style')).toEqual([
      '25.026',
      '#FEC',
      'stroke:#181818;stroke-width:2;',
    ]);
    expect(attrs(usecase, 'text', 'font-family')).toEqual(['Courier']);
  });

  it('p_desc_tag: a tag reaches the box, the name and the stereotype, on its own leaf only', () => {
    const svg = render('p_desc_tag');
    const comp = entity(svg, 'Comp');
    expect(attrs(comp, 'rect', ...BOX)).toEqual(['82.7', '62', '#FFC0CB', 'stroke:#008000;stroke-width:3;', '10']);
    expect(attrs(comp, 'text', ...TEXT)).toEqual(['218.65', '#00F', '16', undefined, 'italic', undefined]);
    expect(attrs(entity(svg, 'Cold'), 'rect', ...BOX)).toEqual([
      '83.3',
      '58',
      '#F1F1F1',
      'stroke:#181818;stroke-width:0.5;',
      '2.5',
    ]);
  });

  it('p_desc_width_align: MinimumWidth, MaximumWidth and HorizontalAlignment size and place the text', () => {
    const svg = render('p_desc_width_align');
    expect(attrs(entity(svg, 'R'), 'rect', 'width', 'height')).toEqual(['220', '34']);
    expect(attrs(entity(svg, 'R'), 'text', 'x', 'font-style')).toEqual(['101.469', 'italic']);
    expect(attrs(entity(svg, 'C'), 'rect', 'width', 'height')).toEqual(['94.025', '42']);
  });

  it('a caller theme keeps its reach over a font the document does not set', () => {
    const svg = render('p_desc_width_align', { theme: { fontSize: 20 } });
    expect(attrs(entity(svg, 'R'), 'text', 'font-size')).toEqual(['20']);
    expect(attrs(entity(svg, 'C'), 'text', 'font-size')).toEqual(['12']);
  });
});

describe('ports', () => {
  it('p_port_style: the box and the label read the port style; an inline colour wins', () => {
    const svg = render('p_port_style');
    const port = ['12', '12', '#FFC0CB', 'stroke:#F00;stroke-width:1.5;', undefined];
    expect(attrs(entity(svg, 'C.p1'), 'rect', ...BOX)).toEqual(port);
    expect(attrs(entity(svg, 'C.p2'), 'rect', 'fill')).toEqual(['#FF0']);
    expect(attrs(entity(svg, 'C.p1'), 'text', ...TEXT)).toEqual([
      '17.668',
      '#00F',
      '18',
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('state leaves', () => {
  const SDL_FRAME = '<rect x="172.92" y="10" width="62.15" height="44" fill="#FF0" ';

  it('p_state_leaf_style: a state reads stateDiagram, a sdlreceive frame the class diagram', () => {
    const svg = render('p_state_leaf_style');
    const names = ['width', 'height', 'fill', 'style', 'rx'];
    expect(attrs(entity(svg, 'S'), 'rect', ...names)).toEqual([
      '50',
      '50',
      '#FFC0CB',
      'stroke:#F00;stroke-width:2;',
      '2.5',
    ]);
    expect(attrs(entity(svg, 'T'), 'rect', ...names)).toEqual([
      '50',
      '50',
      '#90EE90',
      'stroke:#F00;stroke-width:2;',
      '2.5',
    ]);
    expect(svg).toContain(`${SDL_FRAME}style="stroke:#00F;stroke-width:0.5;" rx="2.5" ry="2.5"/>`);
    expect(svg).toContain('viewBox="0 0 249 181"');
  });

  it('a caller theme leaves the sdlreceive frame its own corner', () => {
    expect(render('p_state_leaf_style', { theme: 'dark' })).toMatch(/<rect x="172\.92"[^>]* rx="2\.5" ry="2\.5"/);
  });
});

describe('a caller`s minimumWidth on a leaf is its style`s MinimumWidth (#312)', () => {
  const theme = (minimumWidth?: number): RenderOptions => {
    const bucket = minimumWidth === undefined ? {} : { minimumWidth };
    const elements = { usecase: bucket, actor: bucket, circle: bucket, component: bucket };
    return partialTheme({ colors: { elements } });
  };
  const viewBox = (source: string, options: RenderOptions): string | undefined =>
    / viewBox="([^"]*)"/.exec(renderSource(source, options))?.[1];

  // The jar's boxes with `<name> { MinimumWidth 200 }` written (`class-entity-images/actor-minwidth` for the actor).
  it.each([
    ['usecase U', '0 0 174 70'],
    ['actor U', '0 0 211 92'],
    ['() U', '0 0 213 75'],
  ])('%s is widened by it', (leaf, box) => {
    const source = uml('allow_mixing', 'class A', leaf);
    expect(viewBox(source, theme(200))).toBe(box);
  });

  it('a component honours it', () => {
    const svg = renderSource(uml('allow_mixing', 'class A', 'component U'), theme(200));
    expect(Number(attrs(entity(svg, 'U'), 'rect', 'width')[0])).toBeGreaterThanOrEqual(200);
  });
});

describe('a state leaf under a caller theme with an empty `colors.elements`', () => {
  it('keeps the corner the document gives it', () => {
    const source = uml('allow_mixing', ...style('.s { RoundCorner 12 }'), 'class A', 'state St <<s>>');
    const corner = (options: RenderOptions): string | undefined =>
      attrs(entity(renderSource(source, options), 'St'), 'rect', 'rx')[0];
    expect([corner({}), corner(partialTheme({ colors: { elements: {} } }))]).toEqual(['6', '6']);
  });
});
