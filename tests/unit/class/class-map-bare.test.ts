/**
 * Bare `map Name` (no `{` body) — upstream this is NOT CommandCreateMap
 * (whose start regex mandates a trailing `{`) but a TYPE alternative of
 * CommandCreateClass itself (CommandCreateClass.java:87: `...|dataclass|
 * record|map`), mapped through `LeafType.getLeafType` to an empty MAP leaf.
 * Jar probe confirmed: `@startuml map map0 @enduml` renders an empty map,
 * data-diagram-type CLASS. Pinned by Phase L iteration 5 of mission
 * object-dot-sync (fixture gatefi-65-curu360).
 *
 * @see ~/git/plantuml/.../classdiagram/command/CommandCreateClass.java:87
 * @see ~/git/plantuml/.../abel/LeafType.java#getLeafType
 */

import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { parseClass as parseClassRaw } from '../../../src/diagrams/class/parser.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { entityView, mapEntries, noteView } from '../../helpers/class-view.js';

function parse(source: string): ClassDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

describe('bare map declaration (CommandCreateClass TYPE=map)', () => {
  it('parses gatefi-65-curu360 shape: bare map + empty-body map', () => {
    const ast = parse('map map0\nmap map1 {\n}');
    expect(ast.classifiers.map((c) => ({ id: c.id, kind: c.kind }))).toEqual([
      { id: 'map0', kind: 'map' },
      { id: 'map1', kind: 'map' },
    ]);
    expect(ast.classifiers[0]!.rows ?? []).toEqual([]);
  });

  it('bare map with display/as/stereotype/color header parts', () => {
    const ast = parse('map "Display" as M1 <<s>> #pink');
    const m = ast.classifiers[0]!;
    expect(m.kind).toBe('map');
    expect(m.id).toBe('M1');
    expect(m.display).toBe('Display');
    expect(entityView(m).stereotype).toBe('s');
    expect(entityView(m).color).toBe('#FFC0CB');
  });

  it('multiline form still wins for map X { (rows parsed, not class members)', () => {
    const ast = parse('map M {\nk => v\n}');
    expect(mapEntries(ast.classifiers[0]!)).toEqual([['k', 'v']]);
  });

  it('map <|-- Foo stays a relationship (name-start guard unaffected)', () => {
    const ast = parse('class map\nclass Foo\nmap <|-- Foo');
    expect(ast.relationships).toHaveLength(1);
  });

  // CommandCreateClass.java:186-262, checked against the jar with scripts/oracle-render.sh (cmc review 2).
  it('resolves without reusing a unique name elsewhere: map X in a package is p.X (java:193)', () => {
    const ast = parse('class X\npackage p {\nmap X\n}');
    expect(ast.classifiers.map((c) => ({ id: c.id, kind: c.kind }))).toEqual([
      { id: 'X', kind: 'class' },
      { id: 'p.X', kind: 'map' },
    ]);
  });

  it('refuses a name another leaf type holds with "Bad name" (muteToType, java:204-205)', () => {
    const refusal = parseRefusalOf(parseClassRaw({ lines: ['class A', 'map A'], type: 'class' }));
    expect(refusal).toMatchObject({ refused: true, message: 'Bad name' });
  });

  it('refuses a leaf under a leaf (checkIfPackageHierarchyIsOk, java:208-210)', () => {
    const refusal = parseRefusalOf(parseClassRaw({ lines: ['class A', 'class A.B', 'map A.B.C'], type: 'class' }));
    expect(refusal).toMatchObject({ message: 'Not a package: A' });
  });

  it('becomes the last entity, so a following note attaches to it (setLastEntity, java:212)', () => {
    const ast = parse('map M\nnote right : n');
    expect(ast.notes).toHaveLength(1);
    expect(noteView(ast.notes[0]!).target).toBe('M');
  });
});
