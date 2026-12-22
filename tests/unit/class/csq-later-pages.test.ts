/**
 * A class `newpage` is a fresh diagram: no earlier page's declaration reaches it, and its own do
 * (`CommandNewpage.java:83-92`, `NewpagedDiagram.java:60-73`). A `newpage` line inside a multi-line command is text.
 */
import { describe, expect, it } from 'vitest';

import { renderPagesSync, renderSync } from '../../../src/index.js';
import { style, uml } from '../../helpers/class-style.js';

const SKIN_FILL = '#F1F1F1';
const ROSE_FILL = '#FEFECE';
const RED_FILL = '#F00';

/** The fill of every class box, in drawing order. */
const boxFills = (svg: string): string[] =>
  [...svg.matchAll(/<g class="entity"[^>]*><rect [^>]*fill="([^"]+)"/g)].map((m) => m[1]!);
const svgStyle = (svg: string): string => /<svg [^>]*style="([^"]*)"/.exec(svg)![1]!;

describe('each class page reads its own declarations', () => {
  it('a background declared after newpage paints the second page alone', () => {
    const [first, second] = renderPagesSync(uml('class A', 'newpage', 'skinparam backgroundColor red', 'class B'));
    expect(svgStyle(first!)).toContain('background:#FFFFFF');
    expect(svgStyle(second!)).toContain('background:#FF0000');
  });

  it('a background declared before newpage does not reach the second page', () => {
    const [first, second] = renderPagesSync(uml('skinparam backgroundColor red', 'class A', 'newpage', 'class B'));
    expect(svgStyle(first!)).toContain('background:#FF0000');
    expect(svgStyle(second!)).toContain('background:#FFFFFF');
  });

  it('a <style> document background is scoped the same way', () => {
    const [first, second] = renderPagesSync(
      uml('class A', 'newpage', ...style('document { BackGroundColor red }'), 'class B'),
    );
    expect([first!, second!].map((svg) => svgStyle(svg).includes('background:#FF0000'))).toEqual([false, true]);
  });

  it('packageStyle picks the shape of its own page only', () => {
    const body = ['package p {', 'class A', '}'];
    const [first, second] = renderPagesSync(uml(...body, 'newpage', 'skinparam packageStyle rectangle', ...body));
    const alone = renderSync(uml('skinparam packageStyle rectangle', ...body));
    const cluster = (svg: string): string => /<!--cluster p-->.*?<(rect|path) /.exec(svg)![1]!;
    expect([cluster(first!), cluster(second!)]).toEqual(['path', cluster(alone)]);
    expect(cluster(alone)).toBe('rect');
  });

  it('a skin line styles its own page only', () => {
    const [first, second] = renderPagesSync(uml('class A', 'newpage', 'skin rose', 'class B'));
    expect([boxFills(first!), boxFills(second!)]).toEqual([[SKIN_FILL], [ROSE_FILL]]);
  });
});

describe('a newpage line inside a multi-line command', () => {
  const red = style('class { BackGroundColor red }');

  it.each([
    ['a named note', ['note as N', 'newpage', 'end note']],
    ['a note on a class', ['note left of A', 'newpage', 'end note']],
    ['a legend', ['legend', 'newpage', 'end legend']],
    ['an enum body', ['enum E {', 'newpage', '}']],
  ])('%s: the declarations after it still reach the page', (_name, block) => {
    const pages = renderPagesSync(uml('class A', ...block, ...red, 'class B'));
    expect(pages).toHaveLength(1);
    expect(boxFills(pages[0]!)).toContain(RED_FILL);
  });
});
