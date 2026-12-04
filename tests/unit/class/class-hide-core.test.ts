/**
 * cmc T8 acceptance: hide/show/remove/restore run on the core diagram (`class-hide-commands.ts`) and layout reads its
 * answers (`class-visibility.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:585-595 (showPortion)
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:778-794,835-850 (isHidden, isNoteWithSingleLinkAttachedTo)
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { hiddenClassIds } from '../../../src/diagrams/class/class-visibility.js';
import { drawnOf } from '../../helpers/class-model.js';
import { parseClass } from './parse-helper.js';

const FORK_PIN = join(__dirname, '../../architecture/cuca-fork-pin.json');
const CLASS_DIR = 'src/diagrams/class/';
const A_AND_B = ['class a {', 'f', 'm()', '}', 'class b {', 'g', 'n()', '}'];

function parse(...lines: string[]): ClassDiagramAST {
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

function drawnById(ast: ClassDiagramAST, id: string): ReturnType<typeof drawnOf> {
  return drawnOf(ast.classifiers.find((c) => c.id === id)!);
}

describe('showPortion folds the hide/show rules in order (CucaDiagram.java:585-595)', () => {
  it('`hide members` then `show a fields`: a shows its fields and hides its methods', () => {
    const ast = parse(...A_AND_B, 'hide members', 'show a fields');
    expect(drawnById(ast, 'a')).toMatchObject({ fields: ['f'], methods: null });
    expect(drawnById(ast, 'b')).toMatchObject({ fields: null, methods: null });
  });

  it('the reverse order hides both: the later `hide members` matches last', () => {
    const ast = parse(...A_AND_B, 'show a fields', 'hide members');
    expect(drawnById(ast, 'a')).toMatchObject({ fields: null, methods: null });
  });
});

describe('a hidden host hides its attached note (isNoteWithSingleLinkAttachedTo)', () => {
  it('`hide A` hides A and the note attached to it alone, not the free note', () => {
    const ast = parse('class A', 'class B', 'note left of A : on A', 'note "free" as N', 'hide A');
    const attached = ast.notes.find((n) => n.text === 'on A')!;
    const free = ast.notes.find((n) => n.id === 'N')!;
    const hidden = hiddenClassIds(ast);
    expect(hidden.has('A')).toBe(true);
    expect(hidden.has(attached.id)).toBe(true);
    expect(hidden.has(free.id)).toBe(false);
    expect(hidden.has('B')).toBe(false);
  });
});

describe('fork pin after T8', () => {
  it('no class-engine entry cites HideOrShow', () => {
    const { forks } = JSON.parse(readFileSync(FORK_PIN, 'utf8')) as { forks: { file: string; upstream: string }[] };
    expect(forks.filter((f) => f.file.startsWith(CLASS_DIR) && f.upstream === 'HideOrShow')).toEqual([]);
  });
});
