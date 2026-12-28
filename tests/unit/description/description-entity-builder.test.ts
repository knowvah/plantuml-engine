/**
 * dsq T1 (D2): a description entity reads the builder upstream's entity reads, `entity.getCurrentStyleBuilder()`
 * (`Entity.java:760-773`): the one current at its creation, or the last when a `skinparam` executed
 * (`CommandSkinParam.java:110`). A link reads its own (`CommandLinkElement.java:351`). Core's images make the entity
 * reads (#303), so those are asserted on the drawing; the same sources are jar rows in
 * `description-entity-images.authored.test.ts` (`builder-*`, `port-stereotype-style`). Jar values: `pofali-42-vule505`
 * and `tests/fixtures/ddd-T2d/skinparam-last-wins.puml` (`ddd-t2d-positional-style.test.ts`).
 */
import { Cluster } from '../../../src/core/svek/Cluster.js';
import { describe, expect, it } from 'vitest';

import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import type { DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import {
  annotateEntityStyles,
  annotateLinkStyles,
} from '../../../src/diagrams/description/description-entity-style.js';
import { renderSync } from '../../../src/index.js';
import { descriptionNode as node, parseDescriptionLines as parse } from '../../helpers/description-parse.js';

const PALEGREEN = 'palegreen';
/** The two as the SVG writes them. */
const PINK_HEX = '#FFC0CB';
const PALEGREEN_HEX = '#98FB98';
const NO_BUILDER = (): undefined => undefined;

const POSITIONAL = [
  '<style>',
  '.a {BackGroundColor pink}',
  '</style>',
  'card red <<a>>',
  'card blue',
  'red --> blue <<a>>',
  '<style>',
  '.a {BackGroundColor palegreen}',
  'arrow { .a { LineColor palegreen } }',
  '</style>',
  'card green <<a>>',
];

/** The first fill drawn in the `<g>` of the entity `qualifiedName`. */
function fillsOf(lines: readonly string[], ...qualifiedNames: string[]): (string | undefined)[] {
  const svg = renderSync(['@startuml', ...lines, '@enduml'].join('\n'));
  return qualifiedNames.map((name) => {
    const group = new RegExp(`<g class="entity" data-qualified-name="${name}"[^>]*>(.*?)</g>`, 's').exec(svg)?.[1];
    return group === undefined ? undefined : / fill="([^"]+)"/.exec(group.replace(/<text[^>]*>/g, ''))?.[1];
  });
}

function noteFill(n: DescriptiveNode): string | undefined {
  return n.entityStyle?.note?.value('BackGroundColor').asString() ?? undefined;
}

describe('dsq T1: the entity builder', () => {
  it('an entity keeps the builder current at its creation (Entity.java:772)', () => {
    expect(fillsOf(POSITIONAL, 'red', 'green')).toEqual([PINK_HEX, PALEGREEN_HEX]);
  });

  it('a skinparam anywhere hands every entity the last builder (Entity.java:766-767)', () => {
    expect(fillsOf(['skinparam shadowing false', ...POSITIONAL], 'red', 'green')).toEqual([
      PALEGREEN_HEX,
      PALEGREEN_HEX,
    ]);
  });

  it('a link reads the builder current at its command, skinparam or not (Link.java:130)', () => {
    const ast = parse('skinparam shadowing false', ...POSITIONAL);
    annotateLinkStyles(ast.links, NO_BUILDER);
    expect(ast.links[0]?.arrowStyle?.value('LineColor').asString()).toBe('#181818');
  });
});

describe("dsq D2: the images that read the diagram's last builder", () => {
  const LATER_STYLE = [
    '<style>',
    'note { BackGroundColor pink }',
    'port { BackGroundColor pink }',
    'card { BackGroundColor pink }',
    '</style>',
    'note "n" as N',
    'card c',
    'component C {',
    '  port p',
    '}',
    '<style>',
    'note { BackGroundColor palegreen }',
    'port { BackGroundColor palegreen }',
    'card { BackGroundColor palegreen }',
    '</style>',
  ];

  it('a note and a port read the last builder (EntityImageNote.java:102), a card the one at its creation', () => {
    const ast = parse(...LATER_STYLE);
    annotateEntityStyles(ast.nodes, NO_BUILDER);
    expect(noteFill(node(ast, 'N'))).toBe(PALEGREEN);
    expect(fillsOf(LATER_STYLE, 'C.p', 'c')).toEqual([PALEGREEN_HEX, PINK_HEX]);
  });

  it('only a note keeps a style on its record: every other image reads its own', () => {
    const ast = parse(...LATER_STYLE);
    annotateEntityStyles(ast.nodes, NO_BUILDER);
    const port = node(ast, 'C').children.find((child) => child.symbol === 'port');
    expect([node(ast, 'c').entityStyle, port?.entityStyle]).toEqual([undefined, undefined]);
  });

  it('an entity-less note reads the builder it is handed, and no style when there is none', () => {
    const ast = parse(...LATER_STYLE);
    const { entity, ...bare } = node(ast, 'N');
    const last = entity?.getSkinParam().getCurrentStyleBuilder() as StyleBuilder;
    annotateEntityStyles([bare], NO_BUILDER);
    expect(bare.entityStyle).toBeUndefined();
    const generations: (number | undefined)[] = [];
    annotateEntityStyles([bare], (generation) => (generations.push(generation), last));
    expect({ generations, fill: noteFill(bare) }).toEqual({ generations: [undefined], fill: PALEGREEN });
  });
});

describe('dsq D2: the port style (EntityImagePort.java:72-73, AbstractEntityImageBorder.java:61-64)', () => {
  const PORTS = ['<style>', 'port { BackGroundColor palegreen }', '.s { BackGroundColor pink }', '</style>'];

  it("a port's style merges its stereotype", () => {
    const lines = [...PORTS, 'component C {', '  port p1 <<s>>', '  port p2', '}'];
    expect(fillsOf(lines, 'C.p1', 'C.p2')).toEqual([PINK_HEX, PALEGREEN_HEX]);
  });
});

describe("dsq D2: a group's cluster style", () => {
  const GROUPS = [
    '<style>',
    'package { LineColor red }',
    'rectangle { LineColor blue; BackGroundColor palegreen }',
    '</style>',
    'rectangle R {',
    '  card c',
    '}',
    'rectangle r',
  ];

  // The cluster's own style is core's, read off the entity where the cluster is built (#302).
  it("a group's symbol picks its cluster style; one with no symbol reads PACKAGE's (Cluster.java:407-412)", () => {
    const { entity } = node(parse(...GROUPS), 'R');
    const last = entity?.getCurrentStyleBuilder() as StyleBuilder;
    const line = (symbol: ReturnType<NonNullable<typeof entity>['getUSymbol']>): string | null | undefined =>
      Cluster.getStyle(last, 'componentDiagram', symbol, entity?.getGroupType(), undefined)
        ?.value('LineColor')
        .asString();
    expect([line(entity?.getUSymbol()), line(undefined)]).toEqual(['blue', 'red']);
  });
});
