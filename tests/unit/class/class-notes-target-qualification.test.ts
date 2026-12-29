/**
 * cdd5-T3c / cmc T4: a note's `of <Entity>` target is the entity
 * `quarkInContext(true, cleanId(idShort))` holds, so a bare target written
 * inside a namespace (or naming a unique entity elsewhere) is the qualified
 * record id, and a `Class::member` target is a tip on that host.
 *
 * Rows closed: cejegu-93-kobo234, muvici-42-dumo371, rilere-84-seba785,
 * tenule-05-fovi294 (note-target-not-namespace-qualified).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:310-323
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:206-232
 */
import { describe, it, expect } from 'vitest';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { tickOfRecord } from '../../helpers/class-link-view.js';
import { noteView } from '../../helpers/class-view.js';

function parse(source: string): ClassDiagramAST {
  const block: UmlSource = {
    lines: source
      .trim()
      .split('\n')
      .map((l) => l.trim()),
    type: 'class',
  };
  const ast = parseClass(block);
  if (!('classifiers' in ast)) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return ast;
}

describe('attached note target qualification', () => {
  it('qualifies a bare target against the current group -- cejegu-93-kobo234', () => {
    const ast = parse(`
      package pragma {
        class PragmaStringMultiTest
        note left of PragmaStringMultiTest : text
      }
    `);
    expect(noteView(ast.notes[0]!).target).toBe('pragma.PragmaStringMultiTest');
    expect(noteView(ast.notes[0]!).namespace).toBe('pragma');
  });

  it('qualifies a bare target via unique-name reuse across namespaces -- rilere-84-seba785', () => {
    const ast = parse(`
      package p1 {
        class A
      }
      package p2 {
        class B
        note left of A : note
      }
    `);
    expect(noteView(ast.notes[0]!).target).toBe('p1.A');
  });

  it('leaves a root-level target unqualified', () => {
    const ast = parse(`
      class Foo
      note left of Foo : text
    `);
    expect(noteView(ast.notes[0]!).target).toBe('Foo');
    expect(noteView(ast.notes[0]!).namespace).toBeUndefined();
  });

  it('keeps a `Class::member` tip suffix while qualifying the host -- CommandFactoryTipOnEntity', () => {
    const ast = parse(`
      package p1 {
        class A {
          field
        }
        note left of A::field
          text
        end note
      }
    `);
    expect(noteView(ast.notes[0]!).target).toBe('p1.A');
    expect(noteView(ast.notes[0]!).ports).toEqual(['field']);
  });

  it('qualifies an attached multi-line note target -- muvici-42-dumo371/tenule-05-fovi294 shape', () => {
    const ast = parse(`
      namespace ns {
        class X
        note right of X
          hello
        end note
      }
    `);
    expect(noteView(ast.notes[0]!).target).toBe('ns.X');
    expect(noteView(ast.notes[0]!).text).toBe('hello');
  });
});

describe('note entity ticks (cmc T4)', () => {
  it('burns GMN, the NOTE leaf, then its link: the next leaf is ent0004', () => {
    const ast = parse(`
      class A
      note right of A : n
      class B
    `);
    expect(tickOfRecord(ast.notes[0])).toBe(3);
    expect(tickOfRecord(ast.classifiers.find((c) => c.id === 'B'))).toBe(5);
  });

  it('creates one TIPS leaf per host and side, ticking only on the first tip', () => {
    const ast = parse(`
      class A {
        x
        y
      }
      note left of A::x
        one
      end note
      note left of A::y
        two
      end note
      class B
    `);
    expect(ast.notes.map((n) => tickOfRecord(n))).toEqual([2, undefined]);
    expect(tickOfRecord(ast.classifiers.find((c) => c.id === 'B'))).toBe(4);
  });

  it('refuses a free note whose alias already holds an entity', () => {
    const block: UmlSource = { lines: ['class N', 'note "t" as N'], type: 'class' };
    const result = parseClass(block);
    expect('message' in result ? result.message : undefined).toBe('Note already created: N');
  });
});
