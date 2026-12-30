/**
 * #446: what the xdot export reads from an activity layout (`activity-xdot.ts#readActivityGraph`), on geometry made
 * by hand: which node is an element, which frame it stands in, and which step each end of an arrow touches.
 */
import { describe, expect, it } from 'vitest';
import { resolveTheme } from '../../../src/core/theme.js';
import type { XdotElement } from '../../../src/core/xdot-export/xdot-picture.js';
import type {
  ActivityEdgeGeo,
  ActivityGeometry,
  ActivityNodeGeo,
} from '../../../src/diagrams/activity/activity-geometry.types.js';
import { readActivityGraph } from '../../../src/diagrams/activity/activity-xdot.js';
import { measured, TEST_MEASURER } from './measured-theme.js';

const TEXTS = { theme: measured(resolveTheme('default')), measurer: TEST_MEASURER };

/** A node of 40 by 20 at `(x, y)`, unless `over` says. */
function node(id: string, kind: string, x: number, y: number, over: Partial<ActivityNodeGeo> = {}): ActivityNodeGeo {
  return { id, kind, x, y, width: 40, height: 20, ...over };
}

/** An arrow through the points, given as `x, y` pairs. */
function arrow(points: readonly (readonly [number, number])[], over: Partial<ActivityEdgeGeo> = {}): ActivityEdgeGeo {
  return { points: points.map(([x, y]) => ({ x, y })), ...over };
}

function layout(over: Partial<ActivityGeometry>): ActivityGeometry {
  return { totalWidth: 200, totalHeight: 200, nodes: [], edges: [], swimlanes: [], ...over };
}

function read(over: Partial<ActivityGeometry>): ReturnType<typeof readActivityGraph> {
  return readActivityGraph(layout(over), TEXTS);
}

/** The elements as a tree of names. */
type Tree = { [name: string]: Tree };
function treeOf(elements: readonly XdotElement[]): Tree {
  return Object.fromEntries(elements.map((element) => [element.path, treeOf(element.children)]));
}

const A = node('action-1', 'action', 0, 0, { label: 'a' });
const B = node('action-2', 'action', 0, 60, { label: 'b' });

describe('readActivityGraph: the elements of a layout', () => {
  it('makes an element of each node the graph has, with its text as its name and its kind as its type', () => {
    const start = node('start-1', 'start', 10, 0, { width: 20 });
    const titled = node('action-2', 'action', 0, 40, { label: 'do **it**', stereotype: 'slow' });
    const { elements } = read({ nodes: [start, titled] });
    expect(elements).toEqual([
      {
        uid: 'start-1',
        path: 'start',
        x: 10,
        y: 0,
        width: 20,
        height: 20,
        order: 0,
        attributes: { type: 'start' },
        children: [],
      },
      {
        uid: 'action-2',
        path: 'do it',
        x: 0,
        y: 40,
        width: 40,
        height: 20,
        order: 1,
        attributes: { label: 'do it', type: 'activity', stereotype: 'slow' },
        children: [],
      },
    ]);
  });

  it.each([
    ['action', 'activity', 'activity'],
    ['stop', 'stop', 'stop'],
    ['end', 'end', 'end'],
    ['if-split', 'if', 'branch'],
    ['while-header', 'while', 'branch'],
    ['repeat-cond', 'repeat while', 'branch'],
    ['if-merge', 'merge', 'merge'],
    ['repeat-start', 'repeat', 'merge'],
    ['fork-bar', 'fork', 'bar'],
    ['join-bar', 'join', 'bar'],
    ['split-bar', 'split', 'bar'],
    ['split-join-bar', 'join', 'bar'],
    ['spot', 'connector', 'connector'],
    ['note', 'note', 'note'],
    ['partition', 'partition', 'partition'],
    ['group', 'group', 'group'],
  ])('names a %s without a text `%s`, of type `%s`', (kind, name, type) => {
    const [element] = read({ nodes: [node('n-1', kind, 0, 0)] }).elements;
    expect([element!.path, element!.attributes]).toEqual([name, { type }]);
  });

  it('names a note `note` whatever it says, and keeps what it says as its label', () => {
    const [element] = read({ nodes: [node('note-1', 'note', 0, 0, { label: 'mind this' })] }).elements;
    expect([element!.path, element!.attributes]).toEqual(['note', { label: 'mind this', type: 'note' }]);
  });

  it('has no element for a node that draws nothing, nor for a text of a diamond', () => {
    const nodes = [
      node('if-split-1', 'if-split', 0, 0, { label: 'ok?' }),
      node('if-own-label-2', 'if-own-label', 0, 0, { label: 'ok?' }),
      node('if-label-3', 'if-label', 40, 0, { label: 'yes' }),
      node('label-4', 'label', 0, 40, { width: 0, height: 0 }),
      node('goto-5', 'goto', 0, 40, { width: 0, height: 0 }),
      node('break-6', 'break', 0, 40, { width: 0, height: 0 }),
    ];
    const { elements, geo } = read({ nodes });
    expect(elements.map((element) => element.uid)).toEqual(['if-split-1']);
    // The texts are drawn with their diamond; the others on the page.
    expect(geo.nodes.map((drawn) => drawn.xdotOwner)).toEqual([
      'if-split-1',
      'if-split-1',
      'if-split-1',
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('draws a text that no diamond comes before on the page', () => {
    const { geo } = read({ nodes: [node('if-label-1', 'if-label', 0, 0, { label: 'stray' })] });
    expect(geo.nodes[0]!.xdotOwner).toBeUndefined();
  });

  it('gives a text to the diamond the layout made last', () => {
    const nodes = [
      node('if-split-1', 'if-split', 0, 0),
      node('if-merge-2', 'if-merge', 0, 60),
      node('if-label-3', 'if-label', 40, 60, { label: 'out' }),
    ];
    expect(read({ nodes }).geo.nodes[2]!.xdotOwner).toBe('if-merge-2');
  });

  it('keeps a node that the layout draws twice as one element, at the first place, and marks both drawings', () => {
    const again = { ...A, x: 100 };
    const { elements, geo } = read({ nodes: [A, again] });
    expect(elements.map(({ uid, x }) => [uid, x])).toEqual([['action-1', 0]]);
    expect(geo.nodes.map((drawn) => drawn.xdotOwner)).toEqual(['action-1', 'action-1']);
  });

  it('gives the link of a node as its URL and tooltip', () => {
    const linked = { ...A, url: '[[http://a.example{tip}]]' };
    expect(read({ nodes: [linked] }).elements[0]!.attributes).toEqual({
      label: 'a',
      type: 'activity',
      URL: 'http://a.example',
      tooltip: 'tip',
    });
  });
});

describe('readActivityGraph: frames and swimlanes', () => {
  const outer = node('partition-1', 'partition', 0, 0, { label: 'Outer', width: 200, height: 200 });
  const inner = node('group-2', 'group', 10, 30, { label: 'Inner', width: 100, height: 100 });
  const deep = node('action-3', 'action', 20, 50, { label: 'deep' });
  const shallow = node('action-4', 'action', 120, 150, { label: 'shallow' });
  const outside = node('action-5', 'action', 300, 0, { label: 'outside' });

  it('puts a node in the innermost frame around it', () => {
    const { elements } = read({ nodes: [outer, inner, deep, shallow, outside] });
    expect(treeOf(elements)).toEqual({ Outer: { Inner: { deep: {} }, shallow: {} }, outside: {} });
  });

  it('does so whatever the order of the layout', () => {
    const { elements } = read({ nodes: [deep, shallow, inner, outside, outer] });
    expect(treeOf(elements)).toEqual({ outside: {}, Outer: { shallow: {}, Inner: { deep: {} } } });
  });

  it('keeps a node that only overlaps a frame out of it', () => {
    const across = node('action-6', 'action', 180, 50, { label: 'across' });
    expect(treeOf(read({ nodes: [outer, across] }).elements)).toEqual({ Outer: {}, across: {} });
  });

  it('keeps two frames of the same box apart: neither is around the other', () => {
    const twin = { ...outer, id: 'partition-9', label: 'Twin' };
    expect(treeOf(read({ nodes: [outer, twin] }).elements)).toEqual({ Outer: {}, Twin: {} });
  });

  const lanes = [
    { name: 'L1', x: 0, width: 100 },
    { name: 'L2', x: 100, width: 100, display: '**Second**' },
  ];
  const chrome = { swimlanes: lanes, swimlaneDividerY: { y1: 5, y2: 195 } };

  it('writes each swimlane as a cluster of the nodes that name it, where two or more are drawn', () => {
    const nodes = [
      { ...A, swimlane: 'L1' },
      { ...B, swimlane: 'L2' },
      node('action-3', 'action', 0, 120, { label: 'c' }),
    ];
    const { elements, geo } = read({ nodes, ...chrome });
    expect(treeOf(elements)).toEqual({ L1: { a: {} }, Second: { b: {} }, c: {} });
    expect(
      elements
        .slice(0, 2)
        .map(({ uid, x, y, width, height, order, attributes }) => ({ uid, x, y, width, height, order, attributes })),
    ).toEqual([
      {
        uid: 'swimlane:L1',
        x: 0,
        y: 5,
        width: 100,
        height: 190,
        order: 3,
        attributes: { label: 'L1', type: 'swimlane' },
      },
      {
        uid: 'swimlane:L2',
        x: 100,
        y: 5,
        width: 100,
        height: 190,
        order: 4,
        attributes: { label: 'Second', type: 'swimlane' },
      },
    ]);
    expect(geo.swimlanes.map((lane) => lane.xdotOwner)).toEqual(['swimlane:L1', 'swimlane:L2']);
  });

  it('puts a frame of a swimlane in its cluster, with what stands in the frame', () => {
    const frame = { ...outer, swimlane: 'L2' };
    const { elements } = read({ nodes: [frame, { ...deep, swimlane: 'L2' }], ...chrome });
    expect(treeOf(elements)).toEqual({ L1: {}, Second: { Outer: { deep: {} } } });
  });

  it('has no cluster for a single swimlane: it is not drawn', () => {
    const { elements } = read({ nodes: [{ ...A, swimlane: 'L1' }], swimlanes: [lanes[0]!] });
    expect(treeOf(elements)).toEqual({ a: {} });
  });
});

describe('readActivityGraph: the arrows of a layout', () => {
  const down = arrow([
    [20, 20],
    [20, 60],
  ]);

  it('names an arrow whose two ends are on a step, from its first point to its last', () => {
    const { links, geo } = read({ nodes: [A, B], edges: [down] });
    expect(links).toEqual([
      { uid: 'arrow:0', ends: { tail: 'action-1', head: 'action-2' }, attributes: { type: 'flow' } },
    ]);
    expect(geo.edges.map((edge) => edge.xdotLink)).toEqual(['arrow:0']);
  });

  it('gives the text of an arrow as its label, without markup', () => {
    const { links } = read({ nodes: [A, B], edges: [{ ...down, label: 'then //go//' }] });
    expect(links[0]!.attributes).toEqual({ label: 'then go', type: 'flow' });
  });

  it('takes an end that is off the border by the rounding of the layout', () => {
    const near = arrow([
      [20, 20 + 5e-7],
      [20, 60 - 5e-7],
    ]);
    expect(read({ nodes: [A, B], edges: [near] }).links).toHaveLength(1);
  });

  it.each([
    [
      'its head is on no step',
      arrow([
        [20, 20],
        [20, 40],
      ]),
    ],
    [
      'its tail is on no step',
      arrow([
        [20, 40],
        [20, 60],
      ]),
    ],
    ['it has one point', arrow([[20, 20]])],
  ])('leaves an arrow unnamed when %s: it is drawn on the page', (_name, edge) => {
    const { links, geo } = read({ nodes: [A, B], edges: [edge] });
    expect(links).toEqual([]);
    expect(geo.edges[0]!.xdotLink).toBeUndefined();
  });

  it('does not end an arrow at a note or at a frame', () => {
    const note = node('note-3', 'note', 0, 60);
    const frame = node('partition-4', 'partition', 0, 60);
    expect(read({ nodes: [A, note], edges: [down] }).links).toEqual([]);
    expect(read({ nodes: [A, frame], edges: [down] }).links).toEqual([]);
  });

  it('names no end where two steps hold the point', () => {
    const beside = node('action-3', 'action', 0, 20, { label: 'beside' });
    expect(read({ nodes: [A, beside, B], edges: [down] }).links).toEqual([]);
  });

  it('ends an arrow at a node that is drawn twice, at either drawing', () => {
    const again = { ...B, x: 100 };
    const across = arrow([
      [20, 20],
      [120, 60],
    ]);
    expect(read({ nodes: [A, B, again], edges: [across] }).links[0]!.ends).toEqual({
      tail: 'action-1',
      head: 'action-2',
    });
  });

  it('keeps an arrow from a step to itself', () => {
    const loop = arrow([
      [40, 10],
      [60, 10],
      [60, 0],
      [20, 0],
    ]);
    expect(read({ nodes: [A], edges: [loop] }).links[0]!.ends).toEqual({ tail: 'action-1', head: 'action-1' });
  });
});

describe('readActivityGraph: the link of a note', () => {
  // The outline of a note has a tip that points at its step, 20 away (`FtileWithNoteOpale.java:208-218`).
  const note = node('note-3', 'note', 60, 0, { label: 'mind', spikeTip: { x: 40, y: 10 } });

  it('links the step that the tip of a note is on to the note, as the other engines write the link of a note', () => {
    const { links } = read({ nodes: [note, A] });
    expect(links).toEqual([
      {
        uid: 'note-link:note-3',
        attributes: { type: 'association', dir: 'none' },
        // A straight line from the tip to the border of the note, as a curve.
        connector: {
          tail: 'action-1',
          head: 'note-3',
          points: [40, 10, 46.666666666666664, 10, 53.333333333333336, 10, 60, 10],
        },
      },
    ]);
  });

  it('writes the links of the notes after the arrows', () => {
    const down = arrow([
      [20, 20],
      [20, 60],
    ]);
    const { links } = read({ nodes: [note, A, B], edges: [down] });
    expect(links.map((link) => link.uid)).toEqual(['arrow:0', 'note-link:note-3']);
  });

  it.each([
    ['has no tip', { spikeTip: undefined }],
    ['points at no step', { spikeTip: { x: 50, y: 10 } }],
  ])('has no link for a note that %s', (_name, over) => {
    const { spikeTip: _tip, ...plain } = note;
    const other = over.spikeTip === undefined ? plain : { ...plain, spikeTip: over.spikeTip };
    expect(read({ nodes: [other, A] }).links).toEqual([]);
  });
});
