/**
 * cdd5-T5d remove-group-not-cascaded (jititi-15-maxe512, xamive-55-lipi586):
 * `remove`/`restore` folds over GROUPS too (`HideOrShow#isApplyable` matches
 * any entity's qualified name), and a removed group removes everything
 * inside it -- `Entity#isRemoved()` checks the parent container first:
 * "if (parentContainer != null && parentContainer.isRemoved()) return true;"
 * @see ~/git/plantuml/.../abel/Entity.java:443-455
 * @see ~/git/plantuml/.../abel/Entity.java:457-465 (group isAloneAndUnlinked)
 */
import { classClusters } from '../../helpers/class-clusters.js';
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { classifierLeaves, layoutClass } from '../../../src/diagrams/class/layout.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { removedClassIds } from '../../helpers/class-model.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { leafId } from '../../helpers/class-view.js';

/** The ids a page draws: core skips what it removes. */
function drawnIds(ast: ClassDiagramAST): { leaves: string[]; groups: string[] } {
  const geo = layoutClass(ast, defaultTheme, new DeterministicMeasurer());
  return { leaves: classifierLeaves(geo.leaves).map((c) => leafId(c)), groups: classClusters(geo).map((ns) => ns.id) };
}

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

describe('remove folds over groups and cascades to their contents', () => {
  it('`remove *` removes the package, so `restore P.A` cannot bring A back (jititi)', () => {
    const ast = parse('package P {\nclass A $shared\nclass B\n}\nremove *\nrestore P.A');
    expect([...removedClassIds(ast)].sort()).toEqual(['P', 'P.A', 'P.B']);
    expect(drawnIds(ast)).toEqual({ leaves: [], groups: [] });
  });

  it('`remove Foo.Bar` removes the nested namespace and its class only (xamive)', () => {
    const ast = parse('namespace Foo {\nnamespace Bar {\nclass Quz\n}\nclass Quz\n}\nnamespace Bar {}\nremove Foo.Bar');
    expect([...removedClassIds(ast)].sort()).toEqual(['Foo.Bar', 'Foo.Bar.Quz']);
    const { leaves, groups } = drawnIds(ast);
    expect(leaves).toContain('Foo.Quz');
    expect(leaves).not.toContain('Foo.Bar.Quz');
    // The empty root namespace is muted to a leaf (`GraphvizImageBuilder.java:413-437`).
    expect(groups).toEqual(['Foo']);
  });

  it('`remove @unlinked` removes a group only when every child is unlinked', () => {
    const ast = parse('package P {\nclass A\n}\npackage Q {\nclass B\n}\nclass C\nB -- C\nremove @unlinked');
    expect([...removedClassIds(ast)].sort()).toEqual(['P', 'P.A']);
  });
});

describe('a removed group keeps its burned uid rank (cdd5 close-b5, xamive)', () => {
  // `Entity`'s ctor assigns the shared uid counter at PARSE time
  // (abel/Entity.java:171) and `remove` only skips the group at export
  // (GraphvizImageBuilder printGroups:413), so a removed namespace leaves a
  // hole in the numbering exactly like a removed leaf does.
  it('leaves the hole of the removed namespace and its class in the drawn uids', () => {
    const ast = parse('namespace Foo {\nnamespace Bar {\nclass Quz\n}\nclass Quz\n}\nnamespace Bar {}\nremove Foo.Bar');
    const geo = layoutClass(ast, defaultTheme, new DeterministicMeasurer());
    expect(classClusters(geo).map((ns) => ns.uid)).toEqual(['ent0001']);
    expect(classifierLeaves(geo.leaves).map((c) => [leafId(c), c.uid])).toEqual([
      ['Foo.Quz', 'ent0004'],
      ['Bar', 'ent0005'],
    ]);
  });
});
