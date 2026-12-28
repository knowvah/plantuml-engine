/**
 * dsq T1 (D2): a description entity reads the builder upstream's entity reads, `entity.getCurrentStyleBuilder()`
 * (`Entity.java:760-773`): the one current at its creation, or the last when a `skinparam` executed
 * (`CommandSkinParam.java:110`). A link reads its own (`CommandLinkElement.java:351`). Jar values: `pofali-42-vule505`
 * and `tests/fixtures/ddd-T2d/skinparam-last-wins.puml` (`ddd-t2d-positional-style.test.ts`).
 */
import { Cluster } from '../../../src/core/svek/Cluster.js';
import { describe, expect, it } from 'vitest';

import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import {
  annotateEntityStyles,
  annotateLinkStyles,
  portStyleQuery,
  readsDiagramBuilder,
} from '../../../src/diagrams/description/description-entity-style.js';
import { descriptionNode as node, parseDescriptionLines as parse } from '../../helpers/description-parse.js';

const PINK = 'pink';
const PALEGREEN = 'palegreen';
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

function fill(n: DescriptiveNode): string | undefined {
  return n.entityStyle?.body?.value('BackGroundColor').asString() ?? undefined;
}

describe('dsq T1: the entity builder', () => {
  it('an entity keeps the builder current at its creation (Entity.java:772)', () => {
    const ast = parse(...POSITIONAL);
    annotateEntityStyles(ast.nodes, NO_BUILDER, defaultTheme);
    expect([fill(node(ast, 'red')), fill(node(ast, 'green'))]).toEqual([PINK, PALEGREEN]);
  });

  it('a skinparam anywhere hands every entity the last builder (Entity.java:766-767)', () => {
    const ast = parse('skinparam shadowing false', ...POSITIONAL);
    annotateEntityStyles(ast.nodes, NO_BUILDER, defaultTheme);
    expect([fill(node(ast, 'red')), fill(node(ast, 'green'))]).toEqual([PALEGREEN, PALEGREEN]);
  });

  it("the query's stereotype is the entity one, not the node record's labels", () => {
    const red = node(parse(...POSITIONAL), 'red');
    delete red.stereotype;
    annotateEntityStyles([red], NO_BUILDER, defaultTheme);
    expect(fill(red)).toBe(PINK);
  });

  it('a link reads the builder current at its command, skinparam or not (Link.java:130)', () => {
    const ast = parse('skinparam shadowing false', ...POSITIONAL);
    annotateLinkStyles(ast.links, NO_BUILDER);
    expect(ast.links[0]?.arrowStyle?.value('LineColor').asString()).toBe('#181818');
  });

  it('an entity-less node with no positional builder reads no style', () => {
    const ast = parse(...POSITIONAL);
    const { entity: _entity, ...bare } = node(ast, 'green');
    delete bare.entityStyle;
    annotateEntityStyles([bare], NO_BUILDER, defaultTheme);
    expect(bare.entityStyle).toBeUndefined();
  });

  it("an entity-less node reads the positional builder at its record's generation", () => {
    const ast = parse(...POSITIONAL);
    const { entity: green, ...bare } = node(ast, 'green');
    delete bare.entityStyle;
    const last = green?.getCurrentStyleBuilder() as StyleBuilder;
    const generations: (number | undefined)[] = [];
    annotateEntityStyles([bare], (generation) => (generations.push(generation), last), defaultTheme);
    expect({ generations, fill: fill(bare) }).toEqual({
      // One read: the group styles that read the diagram's last builder are core's now (#302).
      generations: [bare.styleGeneration],
      fill: PALEGREEN,
    });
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
    annotateEntityStyles(ast.nodes, NO_BUILDER, defaultTheme);
    const port = node(ast, 'C').children.find((child) => child.symbol === 'port');
    expect([
      node(ast, 'N').entityStyle?.note?.value('BackGroundColor').asString(),
      port?.entityStyle?.port?.value('BackGroundColor').asString(),
      fill(node(ast, 'c')),
    ]).toEqual([PALEGREEN, PALEGREEN, PINK]);
  });

  it('readsDiagramBuilder names exactly the note, port, json, map and requirement images', () => {
    const cases: Pick<DescriptiveNode, 'symbol' | 'leafType'>[] = [
      { symbol: 'note' },
      { symbol: 'port' },
      { symbol: 'rectangle', leafType: 'json' },
      { symbol: 'rectangle', leafType: 'map' },
      { symbol: 'rectangle', leafType: 'requirement' },
      { symbol: 'component' },
      { symbol: 'card' },
    ];
    expect(cases.map(readsDiagramBuilder)).toEqual([true, true, true, true, true, false, false]);
  });
});

describe('dsq D2: the port style (EntityImagePort.java:72-73, AbstractEntityImageBorder.java:61-64)', () => {
  const PORTS = ['<style>', 'port { BackGroundColor palegreen }', '.s { BackGroundColor pink }', '</style>'];

  it("a port's style merges its stereotype", () => {
    const ast = parse(...PORTS, 'component C {', '  port p1 <<s>>', '  port p2', '}');
    annotateEntityStyles(ast.nodes, NO_BUILDER, defaultTheme);
    const ports = node(ast, 'C').children.filter((child) => child.symbol === 'port');
    expect(ports.map((p) => p.entityStyle?.port?.value('BackGroundColor').asString())).toEqual([PINK, PALEGREEN]);
  });

  it('portStyleQuery is PORT on the description style name with the stereotype', () => {
    const ast = parse(...PORTS, 'component C {', '  port p1 <<s>>', '}');
    const port = node(ast, 'C').children.find((child) => child.symbol === 'port')!;
    expect(portStyleQuery(port).toString()).toBe(
      StyleQueries.PORT.add('componentDiagram').withStereotype(Stereotype.build('<<s>>')).toString(),
    );
    const { entity: _entity, ...bare } = port;
    expect(portStyleQuery(bare).toString()).toBe(portStyleQuery(port).toString());
  });
});

describe('dsq D2: an entity-less node reads its record (groupOf)', () => {
  const GROUPS = [
    '<style>',
    'package { LineColor red }',
    'rectangle { LineColor blue; BackGroundColor palegreen }',
    'archimate { BackGroundColor pink }',
    '</style>',
    'rectangle R {',
    '  card c',
    '}',
    'rectangle r',
  ];

  function bareOf(name: string): { bare: DescriptiveNode; last: StyleBuilder } {
    const { entity, ...bare } = node(parse(...GROUPS), name);
    delete bare.entityStyle;
    return { bare, last: entity?.getCurrentStyleBuilder() as StyleBuilder };
  }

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

  it("an entity-less leaf reads its keyword's symbol, an archimate one ARCHIMATE's", () => {
    const { bare: plain, last } = bareOf('r');
    annotateEntityStyles([plain], () => last, defaultTheme);
    const { bare: archimate } = bareOf('r');
    archimate.archimate = true;
    annotateEntityStyles([archimate], () => last, defaultTheme);
    expect([fill(plain), fill(archimate)]).toEqual([PALEGREEN, PINK]);
  });
});
