/**
 * `set separator`: the id splitting of `namespace-groups.ts`, dotted link ends, and the phantom groups core builds.
 */

import { describe, it, expect } from 'vitest';
import { splitNamespacePath, leafDisplayName, scopedKey } from '../../../src/diagrams/description/namespace-groups.js';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { layoutDescription } from '../../../src/diagrams/description/layout.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { descriptionAst } from './parse-description-ast.js';

// ---------------------------------------------------------------------------
// splitNamespacePath
// ---------------------------------------------------------------------------

describe('splitNamespacePath', () => {
  it('splits a dotted id into segments', () => {
    expect(splitNamespacePath('aaa.bbb1.ccc01', '.')).toEqual(['aaa', 'bbb1', 'ccc01']);
  });

  it('returns null for a non-qualified (single-segment) id', () => {
    expect(splitNamespacePath('ccc01', '.')).toBeNull();
  });

  it('returns null when the separator is null (disabled)', () => {
    expect(splitNamespacePath('aaa.bbb', null)).toBeNull();
  });

  it('returns null when the separator is undefined (unset)', () => {
    expect(splitNamespacePath('aaa.bbb', undefined)).toBeNull();
  });

  it('returns null when the separator is empty', () => {
    expect(splitNamespacePath('aaa.bbb', '')).toBeNull();
  });

  it('supports a non-dot separator', () => {
    expect(splitNamespacePath('aaa::bbb::ccc', '::')).toEqual(['aaa', 'bbb', 'ccc']);
  });
});

// ---------------------------------------------------------------------------
// leafDisplayName
// ---------------------------------------------------------------------------

describe('leafDisplayName', () => {
  it('returns only the last segment of a qualified id', () => {
    expect(leafDisplayName('aaa.bbb1.ccc01', '.')).toBe('ccc01');
  });

  it('returns the id unchanged when not qualified', () => {
    expect(leafDisplayName('ccc01', '.')).toBe('ccc01');
  });

  it('returns the id unchanged when the separator is disabled', () => {
    expect(leafDisplayName('aaa.bbb1.ccc01', null)).toBe('aaa.bbb1.ccc01');
  });
});

// ---------------------------------------------------------------------------
// dotted endpoint resolution (cmde T4: the port's `resolveQualifiedNode` copy is retired; the parser walks the
// diagram's quarks from the root, `parse-state-entities.ts#resolveEndpointNamespace`)
// ---------------------------------------------------------------------------

describe('dotted endpoint resolution through the diagram', () => {
  const SRV = ['node srv1 {', 'portin br0', '}', 'node srv2 {', 'portin br0', '}'];
  const linkEnds = (lines: string[]): [string, string] => {
    const link = descriptionAst(parseDescription({ lines, type: 'description' })).links[0]!;
    return [link.from, link.to];
  };

  it('walks into an existing container to find a nested entity by dotted path, keyed by the walked segments', () => {
    expect(linkEnds(['set separator .', ...SRV, 'srv1.br0 --> srv2.br0'])).toEqual([
      scopedKey(['srv1', 'br0']),
      scopedKey(['srv2', 'br0']),
    ]);
  });

  it('keeps the written id when the first segment does not exist', () => {
    expect(linkEnds(['set separator .', ...SRV, 'srv9.br0 --> srv1.br0'])[0]).toBe('srv9.br0');
  });

  it('keeps the written id when an intermediate segment does not exist', () => {
    expect(linkEnds(['set separator .', ...SRV, 'srv1.missing.br0 --> srv1.br0'])[0]).toBe('srv1.missing.br0');
  });

  it('keeps a non-qualified id', () => {
    expect(linkEnds(['set separator .', ...SRV, 'br0 --> srv1.br0'])[0]).toBe('br0');
  });

  it('keeps the written id when the separator is disabled', () => {
    expect(linkEnds([...SRV, 'srv1.br0 --> br0'])[0]).toBe('srv1.br0');
  });
});

// ---------------------------------------------------------------------------
// Phantom groups: core's `eventuallyBuildPhantomGroups`, run before the maker is picked (CucaDiagram.java:325-337)
// ---------------------------------------------------------------------------

describe('phantom groups of a separator', () => {
  type Group = [string, string[], Group[]];

  /** `[name, its leaves, its groups]` of the root groups once the diagram is laid out. */
  function groupsOf(...lines: string[]): Group[] {
    const ast = descriptionAst(parseDescription({ lines, type: 'description' }));
    layoutDescription(ast, defaultTheme, new DeterministicMeasurer());
    const names = (entities: Iterable<Entity>): string[] => [...entities].map((e) => e.getName());
    const groupOf = (g: Entity): Group => [g.getName(), names(g.leafs()), [...g.groups()].map(groupOf)];
    return [...ast.diagram!.getRootGroup().groups()].map(groupOf);
  }

  it('makes none when the separator is disabled', () => {
    expect(groupsOf('component aaa.bbb1.ccc01', 'component x')).toEqual([]);
  });

  it('makes none when no id is qualified', () => {
    expect(groupsOf('set separator .', 'component a', 'component b')).toEqual([]);
  });

  it('wraps a dotted leaf in one group per segment, and shares a common prefix', () => {
    expect(
      groupsOf('set separator .', 'component aaa.bbb1.ccc01', 'component aaa.bbb1.ccc02', 'component aaa.bbb2.ccc03'),
    ).toEqual([
      [
        'aaa',
        [],
        [
          ['bbb1', ['ccc01', 'ccc02'], []],
          ['bbb2', ['ccc03'], []],
        ],
      ],
    ]);
  });

  it('reproduces the fidati-41-kofe029 cluster sizes [2,6,10,14]', () => {
    const SIZES: readonly (readonly [string, number])[] = [
      ['bbb1', 6],
      ['bbb2', 10],
      ['bbb3', 2],
      ['bbb4', 14],
    ];
    const leaves = SIZES.flatMap(([name, n]) => Array.from({ length: n }, (_, i) => `component aaa.${name}.c${i}`));
    const [aaa] = groupsOf('set separator .', ...leaves);
    expect(aaa![2].map(([name, members]) => [name, members.length])).toEqual(SIZES);
  });

  // The jar draws `aaa` holding `bbb` and nothing for `ccc`, which has a leaf for its parent.
  it('keeps aaa.bbb a direct member of aaa beside aaa.bbb.ccc, as the jar draws it', () => {
    expect(groupsOf('set separator .', 'component aaa.bbb', 'component aaa.bbb.ccc')).toEqual([['aaa', ['bbb'], []]]);
  });

  // `CommandCreateElementFull.java:319-321`: a redeclaration under the same quark reuses the entity.
  it('does not make a second leaf of a dotted id declared twice', () => {
    expect(groupsOf('set separator .', 'component aaa.bbb2.ccc02', 'component aaa.bbb2.ccc02')).toEqual([
      ['aaa', [], [['bbb2', ['ccc02'], []]]],
    ]);
  });

  it('groups a dotted leaf within the container it is declared in', () => {
    expect(groupsOf('set separator .', 'frame frame1 {', 'component aaa.ccc', '}')).toEqual([
      ['frame1', [], [['aaa', ['ccc'], []]]],
    ]);
  });
});

// ---------------------------------------------------------------------------
// Container-scoped identity (mission I1b)
// ---------------------------------------------------------------------------

describe('scopedKey', () => {
  it('joins segments with the internal (non-user) separator', () => {
    expect(scopedKey(['srv1', 'br0'])).toBe('srv1' + '\u0000' + 'br0');
  });

  it('returns the bare id unchanged for a zero-ancestor (root) segment list', () => {
    expect(scopedKey(['ccc01'])).toBe('ccc01');
  });
});
