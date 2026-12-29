/**
 * dss T3f: a note is a leaf of the pass its scope belongs to
 * (`GroupMakerState.java:113-136`, `SvekResult.java:82-90`). Expected values are
 * the jar's (`scripts/oracle-render.sh`; rows `state__probe-note-in-*`).
 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { classifyDiagram } from '../../../src/diagrams/state/state-composite-classify.js';
import { noteFlatLinks, noteScopesOf, hasLocalContent } from '../../../src/diagrams/state/state-composite-detect.js';
import type { StateDiagramAST, StateNote } from '../../../src/diagrams/state/ast.js';
import type { StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { rootLinesOf } from '../../helpers/state-layout-capture.js';
import { linkNoteText } from '../../helpers/state-model.js';
import { noteNotches, type NotchSide } from '../../helpers/svg-note-notch.js';
import { renderSync } from '../../../src/index.js';
import { noteText, transitionView } from '../../helpers/state-view.js';

function block(...lines: string[]): UmlSource {
  return { lines, type: 'state' };
}

function ast(...lines: string[]): StateDiagramAST {
  const parsed = parseState(block(...lines));
  if ('refused' in parsed) throw new Error(parsed.message);
  return parsed;
}

function geometry(...lines: string[]): ReturnType<typeof layoutState> {
  return layoutState(ast(...lines), defaultTheme, new DeterministicMeasurer());
}

/** Each drawn note and the side its notch points to (`undefined`: the plain box). */
function notches(...lines: string[]): [string, NotchSide | undefined][] {
  return [...noteNotches(renderSync(['@startuml', ...lines, '@enduml'].join('\n')))];
}

function kinds(nodes: readonly StateNodeGeo[]): string[] {
  return nodes.map((n) => `${n.kind}:${n.creationIndex ?? ''}`);
}

describe('parser passes (`StateDiagramFactory.java:97-105`)', () => {
  it('creates an attached note after every link of the document', () => {
    // jar: `state B`, `note left of B : k`, `C --> D` is B ent1, C ent2, D ent3,
    // lnk4, GMN5, note ent6.
    const parsed = ast('state B', 'note left of B : k', 'C --> D');
    expect(parsed.notes?.[0]?.creationIndex).toBe(6);
    expect(transitionView(parsed.transitions[0])?.creationIndex).toBe(4);
  });

  it('skips the note Link ctor tick before the next note (`Link.java:135`)', () => {
    // jar twonotes: B ent1, GMN2, note ent3, lnk4, GMN5, note ent6.
    const parsed = ast('state B', 'note left of B : a', 'note left of B : bb');
    expect(parsed.notes?.map((n) => n.creationIndex)).toEqual([3, 6]);
  });

  it('counts the multi-line form the same way', () => {
    const parsed = ast('state B', 'note left of B', 'a', 'end note', 'note left of B', 'bb', 'end note');
    expect(parsed.notes?.map((n) => n.creationIndex)).toEqual([3, 6]);
  });

  it('does not make a group the last entity (`CucaDiagram.java:349-365`)', () => {
    const refused = parseState(block('state A {', 'note left : k', '}')) as ParseRefusal;
    expect(refused.message).toBe('Nothing to note to');
  });
});

describe('note target refusal (`CucaDiagram.java:266-274`)', () => {
  it('refuses the current group as its own target', () => {
    const refused = parseState(block('state A {', 'state B', 'note left of A : k', '}')) as ParseRefusal;
    expect(refused.message).toBe('Not known: A');
  });

  it('accepts a state outside the current group', () => {
    const parsed = ast('state Z', 'state A {', 'state B', 'note left of Z : k', '}');
    expect(parsed.notes?.[0]).toMatchObject({ target: 'Z', scopeId: 'A' });
  });

  it('accepts another note as the target', () => {
    const parsed = ast('note as N', 'k', 'end note', 'note left of N : j');
    expect(parsed.notes?.[1]?.target).toBe('N');
  });

  it('finds a dotted name by its path, and names the target by its entity', () => {
    const parsed = ast('state A.B', 'note left of A.B : k');
    expect(parsed.notes?.[0]?.target).toBe('B');
    expect(parsed.states.map((s) => [s.id, s.children.map((c) => c.id)])).toEqual([['A', ['B']]]);
  });

  it('refuses a note linked across a concurrent region (`StateDiagram.java:232-241`)', () => {
    const refused = parseState(
      block('state A {', 'state B', '--', 'state C', 'note left of B : k', '}'),
    ) as ParseRefusal;
    expect(refused.refused).toBe(true);
    expect(refused.message).toContain('cannot be linked out of this concurrent state');
  });

  it('accepts a note linked inside its region', () => {
    const parsed = ast('state A {', 'state B', '--', 'state C', 'note left of C : k', '}');
    expect(parsed.notes?.[0]?.scopeId).toBe('A::CONC1');
  });
});

describe('note body lines (`BlocLines#removeEmptyColumns`, `BlocLines.java:234-263`)', () => {
  it('strips only the common columns, keeps blank lines and trailing spaces', () => {
    const parsed = ast('state B', 'note as N', '  aaa  ', '', '    bbb', 'end note');
    expect(noteText(parsed.notes?.[0])).toBe('aaa  \n\n  bbb');
  });

  it('applies to a link note, keeping its relative indent', () => {
    const parsed = ast('A --> B', 'note on link', ' aaa', '  bbb', 'end note');
    expect(linkNoteText(parsed.transitions[0])).toBe('aaa\n bbb');
  });

  it('trims a one-line link note', () => {
    const parsed = ast('A --> B', 'note on link :   aaa  ');
    expect(linkNoteText(parsed.transitions[0])).toBe('aaa');
  });
});

describe('classification reads note links (`Entity.java:706-708`)', () => {
  const scoped = (scopeId: string, target?: string): StateNote => ({
    id: 'n',
    scopeId,
    ...(target !== undefined ? { target, position: 'left' as const } : {}),
  });

  it('gives a note link its scope as the container, a region its owner', () => {
    expect(noteFlatLinks([scoped('A', 'B')])).toEqual([{ from: '[*]', to: 'B', scopeId: 'A' }]);
    expect(noteFlatLinks([scoped('A::CONC2', 'B')])).toEqual([{ from: '[*]', to: 'B', scopeId: 'A' }]);
    expect(noteFlatLinks([scoped('', 'B')])).toEqual([{ from: '[*]', to: 'B' }]);
    expect(noteFlatLinks([scoped('A')])).toEqual([]);
    expect(noteFlatLinks(undefined)).toEqual([]);
  });

  it('a note inside a composite linked out makes the composite a cluster', () => {
    const parsed = ast('state Z', 'state A {', 'state B', 'note left of Z : k', '}');
    expect(classifyDiagram(parsed.states, parsed.transitions, parsed.notes).kindOf.get('A')).toBe('cluster');
    // cms T9: core `Entity#isAutarkic` reads the note's link from the diagram itself, not from the notes argument.
    expect(classifyDiagram(parsed.states, parsed.transitions).kindOf.get('A')).toBe('cluster');
  });

  it('a note outside linked to a composite inside it leaves the composite autonom', () => {
    const parsed = ast('state A {', 'state B', '}', 'note left of A : k');
    expect(classifyDiagram(parsed.states, parsed.transitions, parsed.notes).kindOf.get('A')).toBe('autonom');
  });

  it('a composite holding only a note has local content (`GroupMakerState.java:113`)', () => {
    const parsed = ast('state A {', 'note as N', 'k', 'end note', '}');
    const a = parsed.states[0]!;
    expect(hasLocalContent(a)).toBe(false);
    expect(hasLocalContent(a, noteScopesOf(parsed.notes))).toBe(true);
    expect(classifyDiagram(parsed.states, parsed.transitions, parsed.notes).kindOf.get('A')).toBe('autonom');
  });
});

describe('notes in the geometry tree (rows `state__probe-note-in-*`)', () => {
  it('draws a note in an autonom composite as its child, at the jar position', () => {
    const geo = geometry('state A {', 'state B', 'note as N', 'k', 'end note', '}');
    const a = geo.states[0]!;
    expect(kinds(a.children)).toEqual(['normal:2', 'note:3']);
    // jar: A 7,7 131.75x99; note box x 87.25, y 56.5, 27.5x23.
    expect(a.width).toBeCloseTo(131.75, 2);
    expect(a.height).toBeCloseTo(99, 2);
    const note = a.children[1]!;
    expect(note.x).toBeCloseTo(87.25, 2);
    expect(note.y).toBeCloseTo(56.5, 2);
    expect(note.width).toBeCloseTo(27.5, 2);
  });

  it('folds an attached note`s link into its notch in its own pass', () => {
    expect(notches('state A {', 'state B', 'note left of B : k', '}')).toEqual([['A.GMN3', 'right']]);
  });

  // jar names: `A.GMN5`, `A.CONC1.GMN8` (the first region keeps the composite's own namespace).
  it('keeps each concurrent region its own notes, each folded', () => {
    expect(notches('state A {', 'state B', 'note left of B : k', '--', 'state C', 'note right of C : j', '}')).toEqual([
      ['A.GMN5', 'right'],
      ['A.CONC1.GMN8', 'left'],
    ]);
  });

  it('draws a region-0 holding only a note (`GroupMakerState.java:125`)', () => {
    const geo = geometry('state A {', 'note as N', 'k', 'end note', '--', 'state B', '}');
    expect(geo.states[0]!.concurrentRegions).toHaveLength(2);
    expect(kinds(geo.states[0]!.concurrentRegions![0]!.children)).toEqual(['note:2']);
  });

  it('a composite inks a `||` separator past its own box (`LimitFinder.java:179-182`)', () => {
    // jar conc-vert: separator y2 109, document height 124.
    const geo = geometry('state A {', 'state B', '||', 'state C', '}');
    expect(geo.states[0]!.separators?.[0]?.y2).toBeCloseTo(109, 2);
    expect(geo.totalHeight).toBe(124);
  });

  it('draws a cluster composite note as a child of the shared pass', () => {
    const lines = ['state A {', 'state B', 'note left of B : k', '}', 'C --> B'];
    const a = geometry(...lines).states.find((s) => s.id === 'A')!;
    expect(a.clusterHeaderHeight).toBeDefined();
    expect(a.children.map((c) => c.kind)).toEqual(['normal', 'note']);
    expect(notches(...lines)).toEqual([['A.GMN5', 'right']]);
  });

  it('a note on a cluster composite has no node to notch, so it keeps a dashed line', () => {
    const lines = ['state A {', 'state B', '}', 'note left of A : k', 'C --> B'];
    expect(notches(...lines)).toEqual([['GMN5', undefined]]);
    // The note's link is a core line of the root pass: `lnk7`, from the note (`GMN5`) to `A`.
    expect(rootLinesOf(geometry(...lines)).find((l) => l.from === 'GMN5')).toEqual({
      uid: 'lnk7',
      from: 'GMN5',
      to: 'A',
      hidden: false,
    });
  });
});
