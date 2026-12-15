/**
 * `MindMapDiagram.getSmartLevel`: a marker indented otherwise than the first item is levelled by the
 * marker alone (upstream #3036; it used to throw out of the parser).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/mindmap/MindMapDiagram.java:136-166
 */
import { describe, expect, it } from 'vitest';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { createMindMapDiagram } from '../../../src/diagrams/mindmap/MindMapDiagramFactory.js';

function makeSource(lines: string[]): UmlSource {
  return { lines, type: 'mindmap' };
}

/** The level of `marker` in a diagram whose first marker is `first`. */
function levelAfter(first: string, marker: string): number {
  const diagram = createMindMapDiagram(makeSource([`${first} root`]));
  if ('refused' in diagram) throw new Error(diagram.message);
  return diagram.getSmartLevel(marker);
}

describe('createMindMapDiagram — getSmartLevel', () => {
  it.each([
    ['#*', '\t*#', 1],
    ['  *', ' **', 1],
    ['  *', '   *', 1],
    ['\t*', '\t\t*', 1],
    ['\u00A0*', ' **', 1],
    ['*', '***', 2],
  ])('after %j, %j is level %i', (first, marker, level) => {
    expect(levelAfter(first, marker)).toBe(level);
  });

  it('a purely indentation-consistent org-mode source never throws (control case)', () => {
    const lines = ['* ', '\t* ', '\t\t* ', '\t\t* ', '\t* '];
    expect(() => createMindMapDiagram(makeSource(lines))).not.toThrow();
    const result = createMindMapDiagram(makeSource(lines));
    expect('refused' in result).toBe(false);
  });
});
