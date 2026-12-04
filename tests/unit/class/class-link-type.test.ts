/**
 * cmc T5: `CommandLinkClass`'s arrow groups and the answers `executeArg` derives from them.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:140-148,499-553
 */
import { describe, expect, it } from 'vitest';
import { Direction } from '../../../src/core/abel/Direction.js';
import { LinkDecor } from '../../../src/core/decoration/LinkDecor.js';
import { LinkType } from '../../../src/core/decoration/LinkType.js';
import {
  arrowGroupsOf,
  arrowStyleOf,
  getDirection,
  getLinkType,
  getQueue,
  isInvertedDirection,
  type ArrowGroups,
} from '../../../src/diagrams/class/class-link-type.js';
import { classLinkShapeOf } from '../../../src/diagrams/class/class-link-entities.js';

function groups(arrow: string): ArrowGroups {
  const g = arrowGroupsOf(arrow);
  if (g === undefined) throw new Error(`not an arrow: ${arrow}`);
  return g;
}

describe('arrowGroupsOf', () => {
  it('rejects a long dash run without retrying every split of it (atomic ARROW_BODY1)', () => {
    const DASHES = 200_000;
    const started = performance.now();
    expect(arrowGroupsOf(`${'-'.repeat(DASHES)}!`)).toBeUndefined();
    // Quadratic backtracking took about 0.5 s at 16,000 dashes; linear matching takes a few ms at 200,000.
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('keeps every group when ARROW_BODY1 is atomic', () => {
    expect(arrowGroupsOf('--0->')).toEqual({
      head1: '',
      body1: '--',
      style1: undefined,
      direction: '',
      inside: '0',
      style2: undefined,
      body2: '-',
      head2: '>',
    });
    expect(groups('.(0).')).toMatchObject({ body1: '.', inside: '(0)', body2: '.', head2: '' });
    expect(groups('-left->')).toMatchObject({ body1: '-', direction: 'left', body2: '-', head2: '>' });
  });

  it('splits head, body, style, direction, inside and tail in upstream order', () => {
    expect(arrowGroupsOf('<|-[#red]up0)-*')).toEqual({
      head1: '<|',
      body1: '-',
      style1: '#red',
      direction: 'up',
      inside: '0)',
      style2: undefined,
      body2: '-',
      head2: '*',
    });
  });

  it('rejects a token with no body', () => {
    expect(arrowGroupsOf('<|>')).toBeUndefined();
  });
});

describe('getLinkType (:499-518)', () => {
  it('puts decors2 first and decors1 second', () => {
    expect(getLinkType(groups('<|--*'))).toEqual(new LinkType(LinkDecor.COMPOSITION, LinkDecor.EXTENDS));
  });

  it('goes dashed when either body holds a dot', () => {
    expect(getLinkType(groups('-.>'))).toEqual(new LinkType(LinkDecor.ARROW, LinkDecor.NONE).goDashed());
    expect(getLinkType(groups('.->'))).toEqual(new LinkType(LinkDecor.ARROW, LinkDecor.NONE).goDashed());
  });

  it('maps each INSIDE form to its middle circle', () => {
    const plain = new LinkType(LinkDecor.NONE, LinkDecor.NONE);
    expect(getLinkType(groups('-0-'))).toEqual(plain.withMiddleCircle());
    expect(getLinkType(groups('-0)-'))).toEqual(plain.withMiddleCircleCircled1());
    expect(getLinkType(groups('-(0-'))).toEqual(plain.withMiddleCircleCircled2());
    expect(getLinkType(groups('-(0)-'))).toEqual(plain.withMiddleCircleCircled());
  });
});

describe('getDirection, getQueue and the inversion (:345-372, :520-536)', () => {
  it('reads the written direction', () => {
    expect(getDirection(groups('-left->'))).toBe(Direction.LEFT);
    expect(getDirection(groups('-up->'))).toBe(Direction.UP);
    expect(getDirection(groups('-->'))).toBe(Direction.DOWN);
  });

  it('strips an aggregation o at either end before reading the direction', () => {
    expect(getDirection(groups('o-left-o'))).toBe(Direction.LEFT);
  });

  it('counts the queue, but 1 for a left or right arrow', () => {
    expect(getQueue(groups('--->'))).toBe(3);
    expect(getQueue(groups('-.-'))).toBe(3);
    expect(getQueue(groups('-right->'))).toBe(1);
    expect(getQueue(groups('-left-'))).toBe(1);
  });

  it('inverts a left or up link only', () => {
    expect(isInvertedDirection(groups('-left->'))).toBe(true);
    expect(isInvertedDirection(groups('-up->'))).toBe(true);
    expect(isInvertedDirection(groups('-right->'))).toBe(false);
    expect(isInvertedDirection(groups('-->'))).toBe(false);
  });

  it('takes the style from either bracket (getLazzy)', () => {
    expect(arrowStyleOf(groups('-[#red]->'))).toBe('#red');
    expect(arrowStyleOf(groups('-up[bold]->'))).toBe('bold');
    expect(arrowStyleOf(groups('-->'))).toBeUndefined();
  });
});

describe('classLinkShapeOf', () => {
  it('bundles the four answers', () => {
    const shape = classLinkShapeOf('<|-up-');
    expect(shape).toEqual({
      type: new LinkType(LinkDecor.NONE, LinkDecor.EXTENDS),
      queue: 2,
      inverted: true,
      style: undefined,
    });
  });

  it("answers undefined for a token outside CommandLinkClass's ARROW", () => {
    expect(classLinkShapeOf('<|>')).toBeUndefined();
    expect(classLinkShapeOf('-}')).toBeUndefined();
  });
});
