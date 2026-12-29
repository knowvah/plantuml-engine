/**
 * The uids of a class page, read off the core model (csd D7). `CucaDiagram` has one counter for entities and links
 * (`net/atmp/CucaDiagram.java:240, 325-343`), and what never draws still ticks it: a `GMN` note name, an association
 * point, a lollipop name, an inverted or a removed link.
 */
import { classClusters } from '../../helpers/class-clusters.js';
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutClass } from '../../../src/diagrams/class/layout.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { solvedLinks } from '../../helpers/class-solved.js';
import { leafId } from '../../helpers/class-view.js';

/** Every uid of the page: namespaces, then leaves, then links in link order. */
function uidsOf(...lines: string[]): Record<string, string | undefined> {
  const geo = layoutClass(parseClassLines(...lines), defaultTheme, new DeterministicMeasurer());
  const uids: Record<string, string | undefined> = {};
  for (const { id, uid } of classClusters(geo)) uids[id] = uid;
  for (const leaf of geo.leaves) uids[leafId(leaf)] = leaf.uid;
  for (const { from, to, uid } of solvedLinks(geo)) uids[`${from}>${to}`] = uid;
  return uids;
}

describe('uids: notes', () => {
  it('an attached note burns a rank for its GMN name, and its link takes one (fezugi-39-fujo327, fogexa-30-zupo141)', () => {
    expect(uidsOf('class a', 'note right of a : x', 'class b')).toEqual({
      a: 'ent0001',
      __note_0: 'ent0003',
      'a>GMN2': 'lnk4',
      b: 'ent0005',
    });
  });

  it('a freestanding note takes the next rank', () => {
    expect(uidsOf('class a', 'note "x" as n1', 'n1 .. a', 'class b')).toEqual({
      a: 'ent0001',
      n1: 'ent0002',
      'n1>a': 'lnk3',
      b: 'ent0004',
    });
  });

  it('a member tip and its hidden link take one each', () => {
    expect(uidsOf('class a {', '+m()', '}', 'note right of a::m', 'tip', 'end note', 'class b')).toEqual({
      a: 'ent0001',
      __note_0: 'ent0002',
      'a>a$$$RIGHT': 'lnk3',
      b: 'ent0004',
    });
  });

  it('a namespace, a class, a note and a link share one sequence', () => {
    expect(uidsOf('package ns {', 'class a', '}', 'note right of ns.a : x', 'ns.a --> ns')).toEqual({
      ns: 'ent0001',
      'ns.a': 'ent0002',
      __note_0: 'ent0004',
      'a>GMN3': 'lnk5',
      'a>ns': 'lnk6',
    });
  });
});

describe('uids: couples and lollipops', () => {
  it('an association point burns two ranks (buvake-41-vulu531)', () => {
    expect(uidsOf('class A', 'class B', 'class C', '(A, B) .. C')).toEqual({
      A: 'ent0001',
      B: 'ent0002',
      C: 'ent0003',
      __assoc0: 'ent0005',
      'A>apoint4': 'lnk7',
      'apoint4>B': 'lnk8',
      'apoint4>C': 'lnk9',
    });
  });

  it('a lollipop burns one for its name (bososa-44-fipu544)', () => {
    expect(uidsOf('class dummy', 'dummy --() lol')).toEqual({
      dummy: 'ent0001',
      __lol0: 'ent0003',
      'dummy>dummylol2': 'lnk4',
    });
  });

  it('the link a couple replaces keeps its rank (jaloja-18-tisu915)', () => {
    const uids = uidsOf('class student', 'class course', 'student -- course', '(student, course) .. enrollment');
    expect([uids['course'], uids['enrollment'], uids['student>apoint5']]).toEqual(['ent0002', 'ent0004', 'lnk7']);
  });

  it('and two when that link was inverted (besepi-37-rori892)', () => {
    const uids = uidsOf('class a', 'class b', 'b -up-> a', '(b, a) .. c');
    expect([uids['b'], uids['c']]).toEqual(['ent0002', 'ent0005']);
  });
});
