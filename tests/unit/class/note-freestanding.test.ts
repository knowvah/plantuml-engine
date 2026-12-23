/**
 * Which note link of a class page is opale: the note then draws notched towards the other end and the link draws
 * nothing itself (`GraphvizImageBuilder.java:131-148`, `isOpalisable`; `:245-265`, the other end must be a node).
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutClass } from '../../../src/diagrams/class/layout.js';
import { renderSync } from '../../../src/index.js';
import { isOpalisable } from '../../../src/core/svek/graphviz-image-builder-opale.js';
import { classDiagramOf } from '../../helpers/class-core-dot.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { solvedLinks } from '../../helpers/class-solved.js';

/** Each link of the page as `from>to`, with ` opale` when it is a note's own outline. */
function linksOf(...lines: string[]): string[] {
  const geo = layoutClass(parseClassLines(...lines), defaultTheme, new DeterministicMeasurer());
  return solvedLinks(geo).map((l) => `${l.from}>${l.to}${l.opale ? ' opale' : ''}`);
}

const NOTE = 'note "x" as N1';

describe('the opale link of a freestanding note', () => {
  it.each([
    ['one link to a class', ['class Bar', NOTE, 'N1 .. Bar'], ['N1>Bar opale']],
    ['the note at the far end', ['class Bar', NOTE, 'Bar .. N1'], ['Bar>N1 opale']],
    ['two links', ['class Bar', 'class Baz', NOTE, 'N1 .. Bar', 'N1 .. Baz'], ['N1>Bar', 'N1>Baz']],
    ['a link to another note', [NOTE, 'note "y" as N2', 'N1 .. N2'], ['N1>N2']],
    [
      'two notes with one link each, beside a plain one',
      ['class Foo', 'class Bar', 'class Baz', NOTE, 'note "y" as N2', 'Foo -- Bar', 'N1 .. Bar', 'N2 .. Baz'],
      ['Foo>Bar', 'N1>Bar opale', 'N2>Baz opale'],
    ],
    [
      'a package: it is a cluster, not a node (cikifu-97-pasu472)',
      ['package p {', 'class A', '}', NOTE, 'p .. N1'],
      ['p>N1'],
    ],
    ['a lollipop', ['class A', 'A -() I', NOTE, 'N1 .. I'], ['A>Alol2', 'N1>I opale']],
    [
      'the point of an association couple (temise-16-neco018)',
      ['class A', 'class B', NOTE, 'A -- B', 'N1 .. (A, B)'],
      ['A>apoint5', 'apoint5>B', 'N1>apoint5 opale'],
    ],
    // `onlyOneLink` skips an invisible link, not a hidden one (jar: tests/fixtures/class-svek/opale-hidden-link.svg).
    ['a hidden link', ['class Bar', NOTE, 'N1 .[hidden]. Bar'], ['N1>Bar opale']],
  ])('%s', (_title, lines, expected) => {
    expect(linksOf(...lines)).toEqual(expected);
  });

  // No class source puts an invisible link on a note: `isOpalisable` is asked directly (`onlyOneLink`, `:367-379`).
  it('is still the only link of the note beside an invisible one', () => {
    const diagram = classDiagramOf('class Bar', 'class Baz', NOTE, 'N1 .. Bar', 'N1 .. Baz');
    const links = diagram.getLinks();
    const note = links[0]!.getEntity1();
    expect([note.getName(), isOpalisable(note, links, false)]).toEqual(['N1', false]);
    links[1]!.setInvis(true);
    expect(isOpalisable(note, links, false)).toBe(true);
    links[0]!.setInvis(true);
    expect(isOpalisable(note, links, false)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Render: a freestanding note that does NOT opalise draws its relationship once
// ---------------------------------------------------------------------------

describe('freestanding note whose connector routes as several beziers', () => {
  // temise-16-neco018 (#164): under graphviz 16.1.1 `N1 .. (Reporter, Queue)`
  // routes as more than one bezier, so `SvekEdge.java:769-770` clears opale and
  // the relationship draws as its own link (`<!--link N1 to apoint21-->`). The
  // note is a plain box with no connector of its own; the jar draws nothing else.
  const SOURCE = [
    '@startuml',
    'class Reporter',
    'class Worker',
    'class WorkerPool',
    'class Queue',
    'class QueueEntry',
    'class Report',
    'Reporter "1" -- "1" Queue',
    'Reporter "1" -- "1" WorkerPool',
    'Reporter "1" -- "*" Report',
    'Queue "1" -- "*" QueueEntry',
    'WorkerPool "1" -- "*" Worker',
    'Worker "1" -- "0..1" QueueEntry',
    'Report "1" -- "*" QueueEntry',
    'note right of Worker',
    '  * Initialisiert die pView',
    '  * berwacht die Ausf?hrung',
    'end note',
    'note left of Queue',
    '  * Enthlt erledigte Jobs',
    '  * Enth?lt n?chste Jobs',
    'end note',
    'note as N1',
    '  * Initialisiert freie Worker',
    '  * Lscht veraltete Entries',
    'end note',
    'N1 .. (Reporter, Queue)',
    '@enduml',
  ].join('\n');

  it('emits the N1 relationship once and no host-less note connector', () => {
    const svg = renderSync(SOURCE, { measurer: new DeterministicMeasurer() });
    const links = [...svg.matchAll(/<!--link ([^>]*?)-->/g)].map((m) => m[1] ?? '');
    expect(links.filter((l) => l.startsWith('N1 ') || l.startsWith('GMN19'))).toEqual(['N1 to apoint21']);
    expect(svg).not.toContain('id=""');
  });
});
