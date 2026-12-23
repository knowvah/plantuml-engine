/**
 * `note on link #color`: the colours reach the core link's `CucaNote` (`CommandFactoryNoteOnLink.java:213-218`), from
 * the single-line and the block form alike. The expected fills and strokes are the jar's, read off
 * `lipazi-06-care921`, `nuvake-96-gofe203` and `lozego-15-coci435`.
 */
import { describe, it, expect } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import { parseClass as parseClassRaw } from '../../../src/diagrams/class/parser.js';
import { parseClassLines } from '../../helpers/class-parse.js';

/** The `[back, line]` colours of the note on `A --> B`. */
function noteColors(...note: string[]): (string | undefined)[] {
  const link = parseClassLines('A --> B', ...note).relationships[0]!.link!;
  const colors = link.getNote()!.getColors();
  return [ColorType.BACK, ColorType.LINE].map((type) => {
    const color = colors.getColor(type);
    return color === undefined ? undefined : (color as { asString(): string }).asString();
  });
}

describe('the colours of a note on a link', () => {
  it('a bare colour is its back colour', () => {
    expect(noteColors('note on link #red: note red')).toEqual(['#FF0000', undefined]);
  });

  it('back;line.dotted:blue;text:white sets its back and its line', () => {
    const spec = '#red;line.dotted:blue;text:white';
    expect(noteColors(`note on link ${spec}`, 'note that is red', 'end note')).toEqual(['#FF0000', '#0000FF']);
  });

  it('are none with no colour spec', () => {
    expect(noteColors('note on link: plain note')).toEqual([undefined, undefined]);
  });

  it('refuses `No link defined` with no prior link (CommandFactoryNoteOnLink.java:204-206)', () => {
    const refusal = parseRefusalOf(parseClassRaw({ lines: ['class A', 'note on link #red: note'], type: 'class' }));
    expect(refusal?.message).toBe('No link defined');
  });
});
