/**
 * A note on a class link: `SvekEdge.java:310-326` merges the note's image with the label by `NotePosition`, left and
 * right with `mergeLR`, top and bottom with `mergeTB`, and the DOT reserves the merged block. The note comes first for
 * LEFT and TOP. Sizes are the jar's DOT tables for `tests/fixtures/class-svek/note-link-*.puml`: the label alone is
 * 51x15, the note alone 99x46.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { classGraphOf } from '../../helpers/class-solved.js';

const NOTE = ['a note', 'on two lines', 'end note'];

/** The label table of the one link `lines` write. */
function reserved(...lines: string[]): unknown {
  const { labelWidth, labelHeight } = classGraphOf(parseClassLines('class A', 'class B', ...lines)).edges[0]!
    .attributes!;
  return [labelWidth, labelHeight];
}

describe('a note on a link: the merged label box', () => {
  it.each([
    ['left', [150, 46]],
    ['right', [150, 46]],
    ['top', [99, 61]],
    ['bottom', [99, 61]],
  ])('%s', (position, box) => {
    expect(reserved('A --> B : the label', `note ${position} on link`, ...NOTE)).toEqual(box);
  });

  it('is at the bottom when no side is written', () => {
    expect(reserved('A --> B : the label', 'note on link', ...NOTE)).toEqual([99, 61]);
  });

  it('is the note alone on a link with no label', () => {
    expect(reserved('A --> B', 'note on link', ...NOTE)).toEqual([99, 46]);
  });
});

describe('a note on a link: the draw order', () => {
  it.each([
    ['left', ['on two lines', 'the label']],
    ['top', ['on two lines', 'the label']],
    ['right', ['the label', 'on two lines']],
    ['bottom', ['the label', 'on two lines']],
  ])('%s', (position, order) => {
    const source = ['class A', 'class B', 'A --> B : the label', `note ${position} on link`, ...NOTE];
    const svg = renderSync(['@startuml', ...source, '@enduml'].join('\n'), { measurer: new DeterministicMeasurer() });
    expect([...svg.matchAll(/>(the label|on two lines)</g)].map((m) => m[1])).toEqual(order);
  });
});

describe('a multi-line creole label (vuresa-33-kumu160)', () => {
  it('measures the text without its tags: the jar DOT has WIDTH="128" HEIGHT="41"', () => {
    expect(reserved('A --> B : <b>Person-Meeting</b>\\nMeetings/Person\\nFk=Meeting.PersonID')).toEqual([128, 41]);
  });
});
