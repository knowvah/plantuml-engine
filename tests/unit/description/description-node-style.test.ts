/**
 * The model of a node-style link label (#236, dsd T18): the label entity and the two links around it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandLinkElement.java:341-464
 */
import { describe, expect, it } from 'vitest';

import { LeafType } from '../../../src/core/abel/LeafType.js';
import type { Link } from '../../../src/core/abel/Link.js';
import { shouldUseNodeStyle } from '../../../src/diagrams/description/description-node-style.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const SKINPARAM = 'skinparam componentDiagramEdgeLabelStyle node';

/** Each link as its ends, its decors at them, its quantifiers and its weight. */
function shapeOf(link: Link) {
  return {
    ends: [link.getEntity1().getName(), link.getEntity2().getName()],
    decors: [link.getType().getDecor2(), link.getType().getDecor1()],
    quantifiers: [link.getQuantifier1(), link.getQuantifier2()],
    weight: link.getWeight(),
  };
}

function modelOf(...lines: string[]) {
  const ast = parseDescriptionLines('component A', 'component B', ...lines);
  const diagram = ast.diagram!;
  const labels = [...diagram.leafs()].filter((leaf) => leaf.getLeafType() === LeafType.STATE_TRANSITION_LABEL);
  return {
    ast,
    labels: labels.map((leaf) => [leaf.getName(), [...leaf.getDisplay()]]),
    links: diagram.getLinks().map(shapeOf),
  };
}

const PLAIN = { ends: ['A', 'B'], decors: ['NONE', 'ARROW'], quantifiers: [undefined, undefined], weight: 1 };

describe('shouldUseNodeStyle (CommandLinkElement.java:372-390)', () => {
  it('hidden beats nonode beats node beats the skinparam, each keyword matched whole and in any case', () => {
    expect(shouldUseNodeStyle('node,hidden', 'node')).toBe(false);
    expect(shouldUseNodeStyle('node,nonode', 'node')).toBe(false);
    expect(shouldUseNodeStyle('#red; NODE', undefined)).toBe(true);
    expect(shouldUseNodeStyle('nodes', undefined)).toBe(false);
    expect(shouldUseNodeStyle(undefined, 'Node')).toBe(true);
    expect(shouldUseNodeStyle('dashed', 'label')).toBe(false);
  });

  it('trims a keyword as `StringUtils.trin` does: a no-break space goes, an ideographic space stays', () => {
    expect(shouldUseNodeStyle('\u00A0node', undefined)).toBe(true);
    expect(shouldUseNodeStyle('\u3000node', undefined)).toBe(false);
  });
});

describe('a node-style link label in the model', () => {
  it('is a leaf between two links of weight 10, each keeping the decor and quantifier of its outer end', () => {
    const { labels, links } = modelOf('A "1" *-[node]-> "2" B : go');
    // `getUniqueSequence("edge_label_")` draws tick 3, after the two components.
    expect(labels).toEqual([['edge_label_3', ['go']]]);
    expect(links).toEqual([
      { ends: ['A', 'edge_label_3'], decors: ['COMPOSITION', 'NONE'], quantifiers: ['1', undefined], weight: 10 },
      { ends: ['edge_label_3', 'B'], decors: ['NONE', 'ARROW'], quantifiers: [undefined, '2'], weight: 10 },
    ]);
  });

  it('a left or up line inverts both links, in the order they were built', () => {
    const { links } = modelOf('A "1" -up[node]-> "2" B : go');
    expect(links).toEqual([
      { ends: ['edge_label_3', 'A'], decors: ['NONE', 'NONE'], quantifiers: [undefined, '1'], weight: 10 },
      { ends: ['B', 'edge_label_3'], decors: ['ARROW', 'NONE'], quantifiers: ['2', undefined], weight: 10 },
    ]);
  });

  it('the records follow: no label, the ends and the quantifiers of their links', () => {
    const { ast } = modelOf('A "1" -up[node]-> "2" B : go');
    expect(ast.links.map((l) => [l.from, l.to, l.label, l.firstLabel, l.secondLabel])).toEqual([
      ['edge_label_3', 'A', undefined, undefined, '1'],
      ['B', 'edge_label_3', undefined, '2', undefined],
    ]);
  });

  it('skips a name an entity already has', () => {
    const { labels } = modelOf('component edge_label_4', 'A -[node]-> B : go');
    expect(labels).toEqual([['edge_label_5', ['go']]]);
  });

  it('the skinparam covers every labelled link; hidden, nonode and an unlabelled line stay one plain link', () => {
    expect(modelOf(SKINPARAM, 'A --> B : go').links).toHaveLength(2);
    expect(modelOf(SKINPARAM, 'A -[nonode]-> B : go')).toMatchObject({ labels: [], links: [PLAIN] });
    expect(modelOf('A -[node,hidden]-> B : go')).toMatchObject({ labels: [], links: [PLAIN] });
    expect(modelOf('A -[node]-> B')).toMatchObject({ labels: [], links: [PLAIN] });
  });

  it('goes with a removed host, and so do both links', () => {
    const { ast } = modelOf('A -[node]-> B : go', 'remove B');
    const diagram = ast.diagram!;
    const label = [...diagram.leafs()].find((leaf) => leaf.getLeafType() === LeafType.STATE_TRANSITION_LABEL)!;
    expect(label.isRemoved()).toBe(true);
    expect(diagram.getLinks().map((link) => link.isRemoved())).toEqual([true, true]);
  });
});
