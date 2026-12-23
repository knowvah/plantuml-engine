/**
 * `SmetanaEdge#drawU`'s structure (`sdot/SmetanaEdge.java:131-200`), each expectation read off the jar's SVG of the same
 * source (`scripts/oracle-render.sh`). The coordinates are dot-engine's and not a target (ruling 2026-08-09).
 */
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../../src/index.js';
import { tagsOf } from '../../../helpers/svg-tags.js';

const LINES = [
  'class A',
  'class B',
  'class C',
  'A *--# B : foo',
  'A "1" --> "2" C [[http://x{y}]] : bar',
  'B -[hidden]-> C',
];

function svgOf(...first: string[]): string {
  return renderSync(['@startuml', ...first, ...LINES, '@enduml'].join('\n'), {
    measurer: new DeterministicMeasurer(),
  });
}

const groupsOf = (svg: string): string[] => svg.match(/<g class="link".*?<\/g>/gs) ?? [];
/** The elements of one group in document order, `/a` where a url closes. */
const elements = (group: string): string[] =>
  [...group.matchAll(/<(\/a|a|path|polygon|rect|text)\b/g)].map((m) => m[1]!);

describe('a link under !pragma layout smetana', () => {
  const svg = svgOf('!pragma layout smetana');
  const [composition, dependency, ...rest] = groupsOf(svg);

  it('draws its extremities, the tail first, before its path and its label', () => {
    expect(elements(composition!)).toEqual(['polygon', 'rect', 'path', 'text']);
  });

  it('puts its url around the extremities and the path only, then the label, the head text and the tail text', () => {
    expect(elements(dependency!)).toEqual(['a', 'polygon', 'path', '/a', 'text', 'text', 'text']);
    expect([...dependency!.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1])).toEqual(['bar', '2', '1']);
    expect(tagsOf(dependency!, 'a')[0]).toMatchObject({ href: 'http://x', title: 'y' });
  });

  it('writes no comment, no source line and no path id', () => {
    expect(svg).not.toContain('<!--link');
    expect(tagsOf(composition!, 'g')).toEqual([
      {
        class: 'link',
        'data-entity-1': 'ent0001',
        'data-entity-2': 'ent0002',
        id: 'lnk4',
        'data-link-type': 'composition',
      },
    ]);
    const [path] = tagsOf(composition!, 'path');
    expect(Object.keys(path!).sort()).toEqual(['d', 'fill', 'stroke', 'stroke-width']);
  });

  it('draws nothing for a hidden link', () => {
    expect(rest).toEqual([]);
  });
});

describe('the ends of a link under !pragma layout smetana', () => {
  const ENDS = ['@startuml', '!pragma layout smetana', 'class A', 'class B'];
  const render = (...lines: string[]): string =>
    renderSync([...ENDS, ...lines, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
  /** The `width` and `height` of each class box. */
  const boxes = (svg: string): string[][] =>
    tagsOf(svg, 'rect')
      .filter((rect) => rect.rx === '2.5')
      .map((rect) => [rect.width!, rect.height!]);

  it("draws the head's quantifier, the tail's, then the tail's role and the head's (:192-197)", () => {
    const [link] = groupsOf(render('A "1"/x --> "2"/y B'));
    expect([...link!.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1])).toEqual(['2', '1', 'x', 'y']);
  });

  // `CucaDiagramFileMakerSmetana` makes no `Kal`: no box, and no room for one around B.
  it('draws no qualifier box and keeps no room for it', () => {
    const svg = render('A --> [Qualifier] B');
    expect(svg).not.toContain('Qualifier');
    expect(boxes(svg)).toEqual([
      ['41.363', '48'],
      ['41.363', '48'],
    ]);
  });

  // `:133-134`: the label is out of the drawing and of its extent. The jar's page is 63 wide too.
  it('counts no hidden link in the extent of the page', () => {
    const svg = render('A -[hidden]-> B : a very very long label that is hidden');
    expect(tagsOf(svg, 'svg')[0]).toMatchObject({ width: '63px' });
    expect(groupsOf(svg)).toEqual([]);
  });
});

describe('the same link under graphviz', () => {
  it('draws its path first, inside its url, with its id', () => {
    const [composition, dependency] = groupsOf(svgOf());
    expect(elements(composition!)).toEqual(['path', 'polygon', 'rect', 'text']);
    expect(elements(dependency!)).toEqual(['a', 'path', 'polygon', 'text', 'text', 'text', '/a']);
    expect(tagsOf(composition!, 'path')[0]).toMatchObject({ id: 'A-B' });
  });
});
