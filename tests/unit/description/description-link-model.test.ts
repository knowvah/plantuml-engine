/**
 * dsd T9: the core `Link` a description link line builds is upstream's (`CommandLinkElement.java:314-363`): the label
 * of
 * `Labels`, its magic arrow, the trailing colours, the arrow style and the stereotype written before the colon; and the
 * display a `note on link` gives it (`CommandFactoryNoteOnLink.java:143-160, 200-225`).
 */
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import type { Link } from '../../../src/core/abel/Link.js';
import { LinkArrow } from '../../../src/core/abel/LinkArrow.js';
import type { HColorSimple } from '../../../src/core/klimt/color/HColorSimple.js';
import { Labels } from '../../../src/diagrams/description/link-labels.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { parseRefusalOf } from '../../../src/core/parse-refusal.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

/** The core link of the one link line in `lines`. */
function linkOf(...lines: string[]): Link {
  return parseDescriptionLines(...lines).links[0]!.link!;
}

const labelLines = (link: Link): string[] | null =>
  link.getLabel().isNull ? null : link.getLabel().asList().map(String);

describe('Labels (Labels.java:46-133)', () => {
  it.each([
    [{ label: '"1" uses "many"' }, ['1', 'uses', 'many', LinkArrow.NONE_OR_SEVERAL]],
    [{ label: '"1" uses' }, ['1', 'uses', undefined, LinkArrow.NONE_OR_SEVERAL]],
    [{ label: 'uses "many"' }, [undefined, 'uses', 'many', LinkArrow.NONE_OR_SEVERAL]],
    [{ label: '"1" uses >' }, ['1', 'uses', undefined, LinkArrow.DIRECT_NORMAL]],
    [{ firstLabel: 'a', label: '"1" uses' }, ['a', '"1" uses', undefined, LinkArrow.NONE_OR_SEVERAL]],
    [{ label: '"whole"' }, [undefined, 'whole', undefined, LinkArrow.NONE_OR_SEVERAL]],
    [{ label: '""' }, [undefined, '', undefined, LinkArrow.NONE_OR_SEVERAL]],
    [{}, [undefined, undefined, undefined, LinkArrow.NONE_OR_SEVERAL]],
  ])('%j', (groups, expected) => {
    const labels = new Labels(groups);
    expect([labels.getFirstLabel(), labels.getLabelLink(), labels.getSecondLabel(), labels.getLinkArrow()]).toEqual(
      expected,
    );
  });
});

describe('the core link of a link line (CommandLinkElement.java:314-363)', () => {
  it('takes the magic arrow off the label, and reverses it with the link', () => {
    const right = linkOf('a --> b : text >');
    expect([labelLines(right), right.getLinkArrow()]).toEqual([['text'], LinkArrow.DIRECT_NORMAL]);
    const up = linkOf('a -up-> b : text >');
    expect([labelLines(up), up.getLinkArrow()]).toEqual([['text'], LinkArrow.BACKWARD]);
  });

  it('keeps a stereotype written as the label in the label, as guillemets, and gives the link none', () => {
    const link = linkOf('a ..> b : <<includes>>');
    expect(labelLines(link)).toEqual(['«includes»']);
    expect(link.getStereotype()).toBeUndefined();
  });

  it('gives the link the stereotype written before the colon, whole, and no label', () => {
    const link = linkOf('a --> b <<x>><<y>>');
    expect(labelLines(link)).toBeNull();
    expect(link.getStereotype()!.getLabels({ start: '<<', end: '>>' })).toHaveLength(2);
  });

  it('keeps an empty quoted label as one empty line', () => {
    expect(labelLines(linkOf('a --> b : ""'))).toEqual(['']);
  });

  it('carries the trailing colours; a bracket colour replaces the line colour', () => {
    const colorOf = (link: Link, type: ColorType): string =>
      (link.getColors().getColor(type) as HColorSimple).asString();
    const trailing = linkOf('a --> b #line:112233;text:445566 : x');
    expect([colorOf(trailing, ColorType.LINE), colorOf(trailing, ColorType.TEXT)]).toEqual(['#112233', '#445566']);
    expect(colorOf(linkOf('a -[#00FF00]-> b #112233 : x'), ColorType.LINE)).toBe('#00FF00');
  });

  it('refuses a colour the colour set does not know, as CommandExecutionResult.badColor()', () => {
    const refusal = parseRefusalOf(parseDescription({ lines: ['a --> b #notacolour'], type: 'description' }));
    expect([refusal?.kind, refusal?.message]).toEqual(['execution', 'No such color']);
  });
});

describe('note on link (CommandFactoryNoteOnLink.java:143-160, 200-225)', () => {
  it('gives one display line per body line, the note its colours', () => {
    const note = linkOf('a --> b', 'note on link #FF0000', '  first', '  second', 'end note').getNote()!;
    expect(note.getDisplay().asList().map(String)).toEqual(['first', 'second']);
    expect((note.getColors().getColor(ColorType.BACK) as HColorSimple).asString()).toBe('#FF0000');
  });

  it('splits a one-line note at its escapes', () => {
    const note = linkOf('a --> b', 'note on link : first\\nsecond').getNote()!;
    expect(note.getDisplay().asList().map(String)).toEqual(['first', 'second']);
  });
});
