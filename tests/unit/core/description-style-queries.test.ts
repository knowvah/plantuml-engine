/**
 * dsq T4 (D3): the core query sites description reads, each asserting the merged value its upstream query answers for
 * a small `<style>` source: `EntityImageDescription`'s three styles (`EntityImageDescription.java:111-157`),
 * `Cluster#getStyle` (`Cluster.java:387-392`), `ClusterHeader`'s title and stereotype styles
 * (`ClusterHeader.java:145-165,209-213`) and the link's cardinality style (`GraphvizImageBuilder.java:124-130`).
 */
import { describe, expect, it } from 'vitest';

import { Colors } from '../../../src/core/abel/Colors.js';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { GroupType } from '../../../src/core/abel/GroupType.js';
import { Stereostyles } from '../../../src/core/abel/Stereostyles.js';
import {
  ACTOR_STICKMAN_BUSINESS,
  ARCHIMATE,
  CLOUD,
  COMPONENT2,
  DATABASE,
  FOLDER,
  FRAME,
  NODE,
  PACKAGE,
  RECTANGLE,
} from '../../../src/core/decoration/symbol/USymbols.js';
import type { USymbol } from '../../../src/core/decoration/symbol/USymbol.js';
import { currentStyleBuilderOf } from '../../../src/core/document-back-color.js';
import { preprocess } from '../../../src/core/preprocessor.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import type { PName } from '../../../src/core/style/PName.js';
import type { Style } from '../../../src/core/style/Style.js';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import { linkArrowStyleOf, linkStylesOf, stylePaint } from '../../../src/core/style/style-reads.js';
import { Cluster } from '../../../src/core/svek/Cluster.js';
import { getStereoStyle, getStyle, type ClusterHeaderGroup } from '../../../src/core/svek/ClusterHeader.js';
import { getDescriptionStyles, getQueryTitle } from '../../../src/core/svek/image/EntityImageDescriptionStyle.js';

const STYLE_NAME = 'componentDiagram';

function builderOf(...style: string[]): StyleBuilder {
  return currentStyleBuilderOf(preprocess(['@startuml', '<style>', ...style, '</style>', '@enduml'].join('\n')));
}

function raw(style: Style | undefined, name: PName): string | null | undefined {
  return style?.value(name).asString();
}

function group(symbol: USymbol | undefined, groupType: GroupType | undefined, label?: string): ClusterHeaderGroup {
  const stereotype = Stereotype.build(label);
  return {
    getGroupType: () => groupType,
    getUSymbol: () => symbol,
    getStereotype: () => stereotype,
    getStereostyles: () => Stereostyles.NONE,
  };
}

describe('EntityImageDescription style queries (EntityImageDescription.java:111-157)', () => {
  const builder = builderOf(
    'component { BackGroundColor pink',
    '  title { LineColor red }',
    '  stereotype { FontColor green } }',
    '.tag { FontSize 20 }',
    'actor { business { title { LineColor blue } } }',
  );

  it('styleTitle, style and styleStereo of a tagged component', () => {
    const styles = getDescriptionStyles(builder, STYLE_NAME, COMPONENT2, Stereotype.build('<<tag>>'), undefined);
    expect(raw(styles.styleTitle, 'LineColor')).toBe('red');
    expect(raw(styles.style, 'BackGroundColor')).toBe('pink');
    expect(raw(styles.style, 'FontSize')).toBe('20');
    expect(raw(styles.styleStereo, 'FontColor')).toBe('green');
  });

  it('a business actor reads ACTOR_BUSINESS_TITLE (java:143-144)', () => {
    expect(getQueryTitle(STYLE_NAME, ACTOR_STICKMAN_BUSINESS).toString()).toBe(
      StyleQueries.ACTOR_BUSINESS_TITLE.add(STYLE_NAME).toString(),
    );
    expect(getQueryTitle(STYLE_NAME, COMPONENT2).toString()).toBe(
      StyleQueries.ELEMENT.add(STYLE_NAME).add('component', 'title').toString(),
    );
    const styles = getDescriptionStyles(builder, STYLE_NAME, ACTOR_STICKMAN_BUSINESS, undefined, undefined);
    expect(raw(styles.styleTitle, 'LineColor')).toBe('blue');
  });

  it('the title and body take the entity colours, the stereotype style does not (java:150-157)', () => {
    const colors = Colors.parse('#line:orange;text:navy', HColorSet.instance(), ColorType.BACK);
    const styles = getDescriptionStyles(builder, STYLE_NAME, COMPONENT2, undefined, colors);
    expect(stylePaint(styles.styleTitle, 'LineColor')).toBe('#FFA500');
    expect(stylePaint(styles.style, 'FontColor')).toBe('#000080');
    expect(raw(styles.styleStereo, 'FontColor')).toBe('green');
  });

  it('a builder that merges nothing answers no style rather than throwing', () => {
    const empty = { getMergedStyle: () => undefined } as unknown as StyleBuilder;
    expect(getDescriptionStyles(empty, STYLE_NAME, COMPONENT2, Stereotype.build('<<tag>>'), undefined)).toEqual({});
  });
});

describe('Cluster#getStyle (Cluster.java:387-392)', () => {
  const builder = builderOf('package { LineColor red }', 'node { LineColor blue }', '.s { Shadowing 3 }');

  it('a package group reads {group, package_}', () => {
    expect(raw(Cluster.getStyle(builder, STYLE_NAME, PACKAGE, GroupType.PACKAGE, undefined), 'LineColor')).toBe('red');
  });

  it('a node group reads {group, node} with its stereotype', () => {
    const style = Cluster.getStyle(builder, STYLE_NAME, NODE, GroupType.PACKAGE, Stereotype.build('<<s>>'));
    expect(raw(style, 'LineColor')).toBe('blue');
    expect(style?.getShadowing()).toBe(3);
  });

  it('a group with no symbol reads USymbols.PACKAGE', () => {
    expect(raw(Cluster.getStyle(builder, STYLE_NAME, undefined, undefined, undefined), 'LineColor')).toBe('red');
  });

  it('a group with no symbol reads USymbols.PACKAGE whatever its group type (java:389)', () => {
    const query = (type: GroupType) => Cluster.getStyleQuery(STYLE_NAME, undefined, type, undefined).toString();
    const asPackage = Cluster.getDefaultStyleDefinition(STYLE_NAME, PACKAGE, undefined).toString();
    expect([query(GroupType.DOMAIN), query(GroupType.REQUIREMENT), query(GroupType.PACKAGE)]).toEqual([
      asPackage,
      asPackage,
      asPackage,
    ]);
    expect(raw(Cluster.getStyle(builder, STYLE_NAME, undefined, GroupType.DOMAIN, undefined), 'LineColor')).toBe('red');
  });

  it('an archimate group reads {group, archimate}', () => {
    const archimate = builderOf('archimate { LineColor #000006 }');
    expect(raw(Cluster.getStyle(archimate, STYLE_NAME, ARCHIMATE, GroupType.PACKAGE, undefined), 'LineColor')).toBe(
      '#000006',
    );
  });

  it("every group symbol reads {group, <symbol's snames>}", () => {
    const symbols = builderOf(
      'rectangle { LineColor #000001 }',
      'frame { LineColor #000002 }',
      'folder { LineColor #000003 }',
      'cloud { LineColor #000004 }',
      'database { LineColor #000005 }',
    );
    const lines = [RECTANGLE, FRAME, FOLDER, CLOUD, DATABASE].map((symbol) =>
      raw(Cluster.getStyle(symbols, STYLE_NAME, symbol, GroupType.PACKAGE, undefined), 'LineColor'),
    );
    expect(lines).toEqual(['#000001', '#000002', '#000003', '#000004', '#000005']);
  });

  it('getDefaultStyleDefinition: a state diagram, then a symbol, then a PACKAGE group, else the bare group (java:288-298)', () => {
    const signature = (diagram: 'componentDiagram' | 'stateDiagram', symbol: USymbol | undefined, type?: GroupType) =>
      Cluster.getDefaultStyleDefinition(diagram, symbol, type).toString();
    expect([
      signature('stateDiagram', NODE, GroupType.STATE),
      signature(STYLE_NAME, undefined, GroupType.PACKAGE),
      signature(STYLE_NAME, undefined, undefined),
    ]).toEqual([
      StyleQueries.STATEDIAG_STATE_GROUP.toString(),
      StyleQueries.PACKAGE_GROUP.add(STYLE_NAME).toString(),
      StyleQueries.GROUP.add(STYLE_NAME).toString(),
    ]);
  });
});

describe('ClusterHeader title and stereotype styles (ClusterHeader.java:145-165,209-213)', () => {
  const builder = builderOf(
    'package { title { FontColor red } }',
    'node { title { FontColor blue } stereotype { FontColor green } }',
  );
  const skinParam = { getCurrentStyleBuilder: (): StyleBuilder => builder };

  it('a node group title reads {composite, title, node}', () => {
    expect(raw(getStyle(STYLE_NAME, group(NODE, GroupType.PACKAGE), skinParam), 'FontColor')).toBe('blue');
  });

  it('a symbol-less PACKAGE group reads PACKAGE_TITLE (java:162-163)', () => {
    expect(raw(getStyle(STYLE_NAME, group(undefined, GroupType.PACKAGE), skinParam), 'FontColor')).toBe('red');
  });

  it("the stereotype style is the group's own symbol's, for the stereotype itself (java:210-214)", () => {
    const style = getStereoStyle(STYLE_NAME, group(NODE, GroupType.PACKAGE, '<<x>>'), skinParam);
    expect(raw(style, 'FontColor')).toBe('green');
  });

  it("a symbol-less PACKAGE group's stereotype reads PACKAGE_GROUP; no stereotype reads no stereotype tier", () => {
    const stereo = builderOf('package { stereotype { FontColor orange } }', 'node { stereotype { FontColor green } }');
    const sp = { getCurrentStyleBuilder: (): StyleBuilder => stereo };
    expect([
      raw(getStereoStyle(STYLE_NAME, group(undefined, GroupType.PACKAGE, '<<x>>'), sp), 'FontColor'),
      raw(getStereoStyle(STYLE_NAME, group(NODE, GroupType.PACKAGE), sp), 'FontColor'),
    ]).toEqual(['orange', 'black']);
  });
});

describe('the cardinality style (GraphvizImageBuilder.java:124-130)', () => {
  it('reads {arrow, cardinality} with the link stereotype', () => {
    const builder = builderOf('arrow { cardinality { FontColor red } }');
    expect(raw(linkStylesOf(builder, undefined, STYLE_NAME).cardinalityStyle, 'FontColor')).toBe('red');
  });
});

describe('the arrow style alone (GraphvizImageBuilder.java:116, SvekEdge.java:289-294)', () => {
  const builder = builderOf('arrow { MaximumWidth 40', '  cardinality { FontColor red } }', '.s { MaximumWidth 90 }');

  it("answers linkStylesOf's arrow style, with and without the link stereotype", () => {
    const tagged = Stereotype.build('<<s>>');
    expect([
      raw(linkArrowStyleOf(builder, undefined, STYLE_NAME), 'MaximumWidth'),
      raw(linkArrowStyleOf(builder, tagged, STYLE_NAME), 'MaximumWidth'),
    ]).toEqual(['40', '90']);
    expect(raw(linkArrowStyleOf(builder, tagged, STYLE_NAME), 'MaximumWidth')).toBe(
      raw(linkStylesOf(builder, tagged, STYLE_NAME).arrowStyle, 'MaximumWidth'),
    );
  });
});
