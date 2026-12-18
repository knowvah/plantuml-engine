/**
 * Where each uml engine's refusal stands: the page lists the source up to the last line the failing command read
 * (`PSystemCommandFactory#executeFewLines` over `IteratorCounter2Impl#getTrace`). Every expected value is the oracle
 * jar's page for the same source.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../../src/index.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { buildBlockUmls } from '../../../../src/core/BlockUmlBuilder.js';
import { parseClass } from '../../../../src/diagrams/class/parser.js';
import { parseDescription } from '../../../../src/diagrams/description/parser.js';
import { errorPageText, type ErrorPageText } from '../../../helpers/error-page-text.js';

const PROBES = {
  'inc.iuml': 'A -> B : one\nA -> B : two\n[bad\nA -> B : four',
  'sinc.iuml': 'state A1\nstate A2\n[[bad\nstate A4',
};

function pageOf(lines: readonly string[]): ErrorPageText {
  const files = new Map(Object.entries(PROBES));
  const includeStore = { has: (path: string) => files.has(path), get: (path: string) => files.get(path) };
  const source = ['@startuml', ...lines, '@enduml'].join('\n');
  return errorPageText(renderSync(source, { measurer: new DeterministicMeasurer(), includeStore }));
}

describe('a refusal the document position cannot name', () => {
  it.each([
    [
      'a sequence line inside an include',
      ['A -> B : zero', '!include inc.iuml', 'A -> B : five', 'A -> B : six'],
      [3, 3],
      ['A -> B : zero', 'A -> B : one', 'A -> B : two', '[bad'],
    ],
    [
      'the second call of a procedure',
      ['!procedure $p($x)', 'class C1', '$x', 'class C2', '!endprocedure', '$p("class C3")', '$p("[[bad")', 'class C6'],
      [4],
      ['class C1', 'class C3', 'class C2', 'class C1', '[[bad'],
    ],
    [
      'the second pass of a loop',
      ['!foreach $x in ["A -> B : a", "[bad", "A -> B : c"]', '$x', '!endfor', 'A -> B : six', 'A -> B : seven'],
      [3],
      ['A -> B : a', '[bad'],
    ],
    [
      'the second piece of a split line',
      ['A -> B : zero', 'A -> B : a%breakline()[bad%breakline()A -> B : c', 'A -> B : six', 'A -> B : seven'],
      [3],
      ['A -> B : zero', 'A -> B : a', '[bad'],
    ],
    [
      'a state line inside an include',
      ['state S', '!include sinc.iuml', 'state T'],
      [3, 3],
      ['state S', 'state A1', 'state A2', '[[bad'],
    ],
  ])('%s', (_name, lines, from, listing) => {
    const page = pageOf(lines);
    expect(page.from).toEqual(from);
    expect(page.listing).toEqual(['@startuml', ...listing]);
  });
});

/** `lines` fail on the command that ends at line `last` of the document, `@startuml` counted. */
const BLOCKS: readonly (readonly [string, readonly string[], number, string])[] = [
  ['class note', ['class A', 'note left of Zed', 'foo', 'end note', 'class B'], 5, 'Not known: Zed'],
  ['class free note', ['class A', 'note as A', 'foo', 'end note', 'class B'], 5, 'Note already created: A'],
  ['component note', ['[A]', 'note left of Zed', 'foo', 'end note', '[B]', '[C]'], 5, 'Not known: Zed'],
  ['component free note', ['[A]', 'note as N #red;line:blue', 'foo', 'end note', '[B]'], 5, 'No such color'],
  ['component json', ['[A]', 'json A {', '"a":1', '}', '[B]', '[C]'], 5, 'JSON already exists: A'],
  ['state note', ['[*] --> A', 'note left of Zed', 'foo', 'end note', 'A --> B'], 5, 'Not known: Zed'],
  ['state link note', ['state A', 'note on link', 'foo', 'end note', 'A --> B'], 5, 'No link defined'],
  ['state free note', ['state A', 'note as A', 'foo', 'end note', 'A --> B'], 5, 'Note already created: A'],
  ['sequence note', ['A -> B', 'note over A #badcol', 'foo', 'end note', 'A -> B'], 5, 'No such color'],
  ['sequence styled note', ['A -> B', 'note over A <<x>> #badcol', 'foo', 'end note', 'A -> B'], 5, 'No such color'],
  ['sequence hnote', ['A -> B', 'hnote over A #badcol', 'foo', 'end hnote', 'A -> B'], 5, 'No such color'],
  ['sequence note over two', ['A -> B', 'note over A, B #badcol', 'foo', 'end note', 'A -> B'], 5, 'No such color'],
  // The jar's message here is `ProtectedCommand`'s crash text (#381); the line and the listing are its own.
  ['sequence ref', ['A -> B', 'ref#nosuch over A, B', 'foo', 'end ref', 'A -> B'], 5, 'No such color'],
  ['sequence ref closed by end', ['A -> B', 'ref#nosuch over A, B', 'foo', 'end', 'A -> B'], 5, 'No such color'],
];

describe('a multi-line command that fails', () => {
  it.each(BLOCKS)('is refused at its last line: %s', (_name, lines, last, message) => {
    const page = pageOf(lines);
    expect(page.from).toEqual([last]);
    expect(page.listing).toEqual(['@startuml', ...lines].slice(0, last));
    expect(page.label.startsWith(`${message} (`)).toBe(true);
  });
});

describe('a single-line command with a bad colour', () => {
  it.each([
    ['component free note', ['[A]', 'note "x" as N #red;line:blue', '[B]']],
    ['sequence note', ['A -> B', 'note over A #badcol : x', 'A -> B']],
    ['sequence ref', ['A -> B', 'ref#nosuch over A, B : x', 'A -> B']],
  ])('is refused at its own line: %s', (_name, lines) => {
    const page = pageOf(lines);
    expect(page.from).toEqual([3]);
    expect(page.listing).toEqual(['@startuml', ...lines].slice(0, 3));
  });
});

describe('a line no command takes', () => {
  // With no end line the command never runs, so its bad colour is never read (`PSystemCommandFactory.java:206-212`).
  it.each([
    ['note', 'note over A #badcol'],
    ['ref', 'ref#nosuch over A, B'],
  ])('is the opening line of a sequence %s with a bad colour nothing closes', (_name, opener) => {
    const page = pageOf(['A -> B', opener, 'foo', 'A -> B', 'A -> B']);
    expect(page.from).toEqual([3]);
    expect(page.listing).toEqual(['@startuml', 'A -> B', opener]);
    expect(page.label).toBe('Syntax Error? (Assumed diagram type: sequence)');
  });

  it('is the last one listed, where a standalone { follows it', () => {
    const page = pageOf(['class A', 'foo bar baz', '{', 'class C', '}', 'class B']);
    expect(page.from).toEqual([3]);
    expect(page.listing).toEqual(['@startuml', 'class A', 'foo bar baz']);
  });

  it('is the opening line of a note nothing closes', () => {
    const page = pageOf(['[*] --> A', 'note left of Zed', 'foo', 'A --> B', 'A --> C']);
    expect(page.from).toEqual([3]);
    expect(page.listing).toEqual(['@startuml', '[*] --> A', 'note left of Zed']);
    expect(page.label).toBe('Syntax Error? (Assumed diagram type: state)');
  });
});

describe('an activity line the parser joined', () => {
  it('counts every line before the refused one', () => {
    const page = pageOf(['start', 'if (a', 'b) then (c)', ':x;', 'endif', '|lane|', ':b;']);
    expect(page.from).toEqual([7]);
    expect(page.listing).toHaveLength(7);
    expect(page.label).toBe(
      'This swimlane must be defined at the start of the diagram. (Assumed diagram type: activity)',
    );
  });

  it('is refused at its own first line when no command takes it', () => {
    const page = pageOf([
      'start',
      'if (a',
      'b) then (c)',
      'switch (x',
      'y)',
      ':foo;',
      'case (1)',
      'endswitch',
      'endif',
    ]);
    expect(page.from).toEqual([5]);
    expect(page.listing.at(-1)).toBe('switch (x');
    expect(page.label).toBe('Syntax Error? (Assumed diagram type: activity)');
  });
});

// A sequence diagram with no participant is a factory's `null`, which the merge skips (`PSystemErrorUtils.java:120-121`).
describe('a sequence source with no participant', () => {
  it("leaves the page to the next factory's refusal", () => {
    const page = pageOf(['autonumber', 'note left', 'foo', 'end note']);
    expect(page.from).toEqual([2]);
    expect(page.listing).toEqual(['@startuml', 'autonumber']);
    expect(page.label).toBe('Syntax Error? (Assumed diagram type: class)');
  });
});

/** No page can show these two: for each, another factory takes the source, or reads further before it fails. */
describe('a bare note with nothing to note to', () => {
  const parsers = { parseClass, parseDescription };
  const shapes = [
    { lines: ['note left : x'], at: 1 },
    { lines: ['note left', 'foo', 'end note'], at: 3 },
  ];
  it.each([
    { parser: 'parseClass' as const, ...shapes[0]! },
    { parser: 'parseClass' as const, ...shapes[1]! },
    { parser: 'parseDescription' as const, ...shapes[0]! },
    { parser: 'parseDescription' as const, ...shapes[1]! },
  ])('is refused by $parser at line $at', ({ parser, lines, at }) => {
    const block = buildBlockUmls(['@startuml', ...lines, '@enduml'].join('\n'))[0]!;
    if (!block.ok) throw new Error('the block did not preprocess');
    expect(parsers[parser](block.source)).toMatchObject({
      kind: 'execution',
      line: at,
      traceIndex: at,
      message: 'Nothing to note to', // `CommandFactoryNoteOnEntity.java:316`
    });
  });
});
