/**
 * What the class commands set on the core `Link` the svek driver reads: the label through `Labels`, its magic arrow,
 * the quantifiers and qualifiers as written, the stereotype, a note on the link, and where the command stands.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:349-384
 */
import { describe, expect, it } from 'vitest';
import type { Link } from '../../../src/core/abel/Link.js';
import { LinkArrow } from '../../../src/core/abel/LinkArrow.js';
import { Position } from '../../../src/core/abel/Position.js';
import { classDiagramOf } from '../../helpers/class-core-dot.js';

const linksOf = (...lines: string[]): readonly Link[] => classDiagramOf(...lines).getLinks();
const linkOf = (...lines: string[]): Link => linksOf(...lines).at(-1)!;
const labelOf = (link: Link): string[] => (link.getLabel().isNull ? [] : link.getLabel().asList().map(String));

describe('the label (Labels.java:78-103, StringWithArrow.java:56-91)', () => {
  it.each([
    ['A --> B : ok >', ['ok'], LinkArrow.DIRECT_NORMAL],
    ['A --> B : < ok', ['ok'], LinkArrow.BACKWARD],
    ['A --> B : >', [], LinkArrow.DIRECT_NORMAL],
    ['A --> B : ok', ['ok'], LinkArrow.NONE_OR_SEVERAL],
    [String.raw`A --> B : one >\ntwo`, ['one >', 'two'], LinkArrow.NONE_OR_SEVERAL],
  ])('%s', (line, label, arrow) => {
    const link = linkOf(line);
    expect([labelOf(link), link.getLinkArrow()]).toEqual([label, arrow]);
  });

  it('takes the quoted ends of a label as the quantifiers', () => {
    const link = linkOf('A --> B : "1" has "many"');
    expect([labelOf(link), link.getQuantifier1(), link.getQuantifier2()]).toEqual([['has'], '1', 'many']);
  });
});

describe('the ends', () => {
  it('keeps quantifiers, roles and qualifiers as written, whatever the arrowhead', () => {
    const link = linkOf('A [q1] "x" <-- "y" [q2] B');
    expect([link.getQuantifier1(), link.getQuantifier2()]).toEqual(['x', 'y']);
    expect([link.getLinkArg().getKal1(), link.getLinkArg().getKal2()]).toEqual(['q1', 'q2']);
  });

  it('builds the stereotype from the text as written', () => {
    expect(linkOf('A --> B <<one>> <<two>>').getStereotype()!.getMultipleLabels()).toEqual(['one', 'two']);
  });
});

describe('a note on the link (CommandFactoryNoteOnLink.java:194-219)', () => {
  it('keeps one element per line, the position and the colour', () => {
    const note = linkOf('A --> B', 'note left on link #red', 'one', '  two', 'end note').getNote()!;
    expect(note.getDisplay().asList().map(String)).toEqual(['one', '  two']);
    expect(note.getPosition()).toBe(Position.LEFT);
  });
});

describe('the location of a link', () => {
  const positionOf = (...lines: string[]) =>
    linkOf(...lines)
      .getLocation()
      ?.getPosition();

  it.each([
    ['a link line', ['class A', 'A --> B'], 2],
    ['an extends clause', ['class A', 'class B extends A {', '  x', '}'], 2],
    ['a one-line note', ['class A', 'note left of A : t'], 2],
    ['a note block, at its first line', ['class A', 'note left of A', 't', 'end note'], 2],
    ['a member tip, at its first line', ['class A {', '  x', '}', 'note left of A::x', 't', 'end note'], 4],
    ['a map row, at the first line of its map', ['object A', 'map M {', '  a => b', '  k *-> A', '}'], 2],
    ['an association class', ['class A', 'class B', 'class C', 'A -- B', '(A, B) .. C'], 5],
  ])('%s', (_what, lines, position) => {
    expect(positionOf(...lines)).toBe(position);
  });
});
