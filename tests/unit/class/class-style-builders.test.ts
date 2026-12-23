/**
 * csq T2 (D2): the class parse executes its `skinparam` and `<style>` declarations in source order, and each element
 * answers the builder upstream reads for it: the entity's (`Entity.java:760-773`), the diagram's
 * (`SkinParam.java:156-162`), the link's (`SvekEdge.java:1369-1371`). A `newpage` page starts from the bare skin
 * (`CommandNewpage.java:80-88`).
 */
import { stylePaint } from '../../../src/core/style/style-reads.js';
import { describe, expect, it } from 'vitest';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import type { PName } from '../../../src/core/style/PName.js';
import type { StyleQuery } from '../../../src/core/style/StyleQuery.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { annotateStyles } from '../../../src/diagrams/class/class-style-annotate.js';
import { diagramBuilderOf, entityBuilderOf, pageBuilderOf } from '../../../src/diagrams/class/class-style-builders.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import type { Relationship } from '../../../src/diagrams/class/ast.js';
import { classifierOf, classSourceOf, parseClassLines } from '../../helpers/class-parse.js';

const RED = ['<style>', 'class { BackGroundColor red }', '</style>'];
const SKIN_FILL = '#f1f1f1';
const SKIN_ARROW = '#181818';
const ARROW = StyleQueries.ARROW.add('classDiagram');

const linkBuilder = (r: Relationship): StyleBuilder => r.link!.getStyleBuilder() as StyleBuilder;

function read(builder: StyleBuilder | undefined, query: StyleQuery, pname: PName): string | undefined {
  return builder?.getMergedStyle(query)?.value(pname).asString() ?? undefined;
}

const fill = (builder: StyleBuilder | undefined): string | undefined =>
  read(builder, StyleQueries.CLASSDIAG_CLASS, 'BackGroundColor');

describe('the class parse executes its declarations in source order', () => {
  it('a class before a <style> keeps the skin on its own builder and reads the <style> on the diagram one', () => {
    const ast = parseClassLines('class A', ...RED, 'class B');
    expect(ast.classifiers.map((c) => fill(entityBuilderOf(c)))).toEqual([SKIN_FILL, 'red']);
    expect(ast.classifiers.map((c) => fill(diagramBuilderOf(c)))).toEqual(['red', 'red']);
  });

  it('with a skinparam anywhere, every class reads the last builder (Entity.java:766-767)', () => {
    const ast = parseClassLines('class A', ...RED, 'class B', 'skinparam nodesep 30');
    expect(ast.classifiers.map((c) => fill(entityBuilderOf(c)))).toEqual(['red', 'red']);
  });

  it('a link keeps the builder at its line even with a later skinparam, unlike an entity', () => {
    const ast = parseClassLines('A --> B', 'skinparam arrowColor green', 'B --> C');
    expect(ast.relationships.map((r) => read(linkBuilder(r), ARROW, 'LineColor'))).toEqual([SKIN_ARROW, 'green']);
    expect(read(entityBuilderOf(classifierOf(ast, 'A')), ARROW, 'LineColor')).toBe('green');
  });

  it('a key assigned twice executes twice, each at its own line', () => {
    const ast = parseClassLines('skinparam arrowColor red', 'A --> B', 'skinparam arrowColor blue', 'B --> C');
    expect(ast.relationships.map((r) => read(linkBuilder(r), ARROW, 'LineColor'))).toEqual(['red', 'blue']);
  });

  it('a <style> block after the last line still reaches the diagram builder', () => {
    const ast = parseClassLines('class A', ...RED);
    expect(fill(diagramBuilderOf(classifierOf(ast, 'A')))).toBe('red');
  });

  it('refuses a <style> block that does not parse', () => {
    const parsed = parseClass(classSourceOf('<style>', 'class { RoundCorner abc }', '</style>', 'class A'));
    expect(parsed).toMatchObject({ kind: 'execution' });
  });
});

describe('newpage', () => {
  it("each page executes only its own declarations, and a later page drops the first page's skin", () => {
    const ast = parseClassLines(
      ...RED,
      'class A',
      'newpage',
      'class B',
      'newpage',
      'skinparam arrowColor green',
      'C --> D',
    );
    const pages = ast.pages ?? [];
    expect(pages.map((page) => fill(pageBuilderOf(page)))).toEqual(['red', SKIN_FILL, SKIN_FILL]);
    expect(pages.map((page) => read(pageBuilderOf(page), ARROW, 'LineColor'))).toEqual([
      SKIN_ARROW,
      SKIN_ARROW,
      'green',
    ]);
  });
});

describe('a hand-built AST', () => {
  it('has no core object, so no builder answers', () => {
    expect([entityBuilderOf({}), diagramBuilderOf({})]).toEqual([undefined, undefined]);
    expect(pageBuilderOf({ classifiers: [], namespaces: [] })).toBeUndefined();
  });

  it('is annotated from the layout services, and left alone without them', () => {
    const { entity: _entity, ...bare } = classifierOf(parseClassLines('object o'), 'o');
    const builder = pageBuilderOf(parseClassLines('<style>', 'object { LineThickness 7 }', '</style>', 'object x'));
    const page = { ...parseClassLines('class Z'), classifiers: [bare] };
    annotateStyles(page, defaultTheme, undefined);
    expect(bare.objectStyles).toBeUndefined();
    annotateStyles(page, defaultTheme, { styleBuilder: () => builder });
    expect(bare.objectStyles?.style.value('LineThickness').asDouble()).toBe(7);
  });
});

describe('skinparam mode dark (D4)', () => {
  it('a dark document is annotated, each colour on its dark side (TitledDiagram.java:292-294)', () => {
    const ast = parseClassLines('skinparam mode dark', 'object o');
    annotateStyles(ast, defaultTheme, undefined);
    expect(stylePaint(classifierOf(ast, 'o').objectStyles?.style, 'BackGroundColor')).toBe('#313139');
  });
});
