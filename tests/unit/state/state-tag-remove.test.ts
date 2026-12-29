/**
 * Mission A4 Phase L iteration 13 (grouped singles, Gap 3): `$tag`
 * declarations + `remove`/`restore` on state diagrams.
 *
 * Upstream mechanism (state-directives.ts's module doc has the full
 * citation set):
 *  - `state Foo $a $b` / `state "A" as a $tagA { }` -- `$tag` tokens on
 *    declarations are `Stereotag`s stored per-entity in a Set
 *    (`Entity#addStereotag`; `CommandCreateState`/`CommandCreatePackageState`
 *    TAGS1/TAGS2 slots).
 *  - `remove`/`restore <what>` is `CommandRemoveRestore` -- a
 *    `classdiagram.command` class `StateDiagramFactory` registers
 *    VERBATIM (not a state-specific reimplementation), so the matching
 *    semantics (`$tag`, `<<stereotype>>`, `@unlinked`, bare/wildcard id)
 *    are identical to the class engine's. Evaluated lazily at the
 *    layout-input boundary; removed entities are excluded from the DOT
 *    graph entirely.
 *  - `@unlinked` matches entities whose every transition connects to an
 *    entity removed by a non-`@unlinked` directive.
 * @see ~/git/plantuml/.../stereo/Stereotag.java
 * @see ~/git/plantuml/.../classdiagram/command/CommandRemoveRestore.java
 * @see ~/git/plantuml/.../statediagram/StateDiagramFactory.java:87
 * @see ~/git/plantuml/.../statediagram/command/CommandCreateState.java
 * @see ~/git/plantuml/.../statediagram/command/CommandCreatePackageState.java
 */
import { describe, it, expect } from 'vitest';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { parseAst } from '../../helpers/parse-ast.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import { layoutState } from '../../helpers/state-layout-capture.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { setLayoutInputObserver } from '../../../src/core/graph-layout.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { StateDiagramAST, State } from '../../../src/diagrams/state/ast.js';

const measurer = new DeterministicMeasurer();

function parse(source: string): StateDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'state' };
  return parseAst(statePlugin, block);
}

function findState(ast: StateDiagramAST, id: string): State | undefined {
  return ast.states.find((s) => s.id === id);
}

/** Capture the DotInputGraph handed to the layout engine for `source`. */
function captureDotGraph(source: string): DotInputGraph {
  const ast = parse(source);
  let g: DotInputGraph | undefined;
  setLayoutInputObserver(({ graph: x }) => {
    g = x;
  });
  try {
    layoutState(ast, defaultTheme, measurer);
  } finally {
    setLayoutInputObserver(undefined);
  }
  return g!;
}

const nodeIds = (g: DotInputGraph): string[] => [...g.nodes.map((n) => n.id)].sort();

describe('$tag parsing on state declarations', () => {
  it('plain leaf: strips the tags and stores them (state Foo $a $b)', () => {
    const ast = parse('state Foo $a $b');
    expect(findState(ast, 'Foo')?.tags).toEqual(['a', 'b']);
  });

  it('stereotyped leaf (pseudostate): tags touch the stereotype (state F $z<<choice>>; the jar refuses a blank between them)', () => {
    const ast = parse('state F $z<<choice>>');
    const f = findState(ast, 'F');
    expect(f?.kind).toBe('choice');
    expect(f?.tags).toEqual(['z']);
  });

  it('composite opener: tags before the brace (state "A" as a $tagA { })', () => {
    const ast = parse('state "A" as a $tagA {\n}');
    const a = findState(ast, 'a');
    expect(a?.display).toBe('A');
    expect(a?.tags).toEqual(['tagA']);
  });

  it('accumulates tags across re-declarations (Set semantics)', () => {
    const ast = parse(['state Foo $a', 'state Foo $b', 'state Foo $a'].join('\n'));
    expect(findState(ast, 'Foo')?.tags).toEqual(['a', 'b']);
  });

  it('frame declarations carry NO tags slot upstream -- $token after the id makes the WHOLE diagram refuse (T8, mission dispatch-by-parse-attempt)', () => {
    // CommandCreatePackage2 has no Stereotag import; a `$tag`-shaped token
    // there is not a recognized frame decoration -- upstream's own
    // `getCandidate` finds no matching Command for this line EITHER (no
    // other StateDiagramFactory registration's grammar accepts a bare
    // `frame F $tagX {` line), so the jar's own parse ALSO fails the whole
    // diagram with "Syntax Error?" (PSystemCommandFactory.java:169-175), not
    // just this one line. Before T8 this port silently dropped the
    // unrecognised line (no state created, rest of a one-line diagram
    // trivially empty); that was permissive, not upstream-faithful --
    // refusing the whole source is the correct behaviour.
    const block: UmlSource = { lines: ['frame F $tagX {', '}'], type: 'state' };
    const refusal = parseRefusalOf(statePlugin.parse(block));
    expect(refusal?.kind).toBe('syntax');
    expect(refusal?.line).toBe(0);
  });
});

describe('filterRemovedEntities at the layout boundary', () => {
  it('DOT graph excludes the removed state and its transition (xoravu-40-gebe122 shape)', () => {
    const source = ['state "A" as a $tagA {', '}', 'state "B" as b $tagB {', '}', 'remove $tagA'].join('\n');
    const g = captureDotGraph(source);
    // ssd T8: the flat pass is core's, whose DOT names each node by its entity uid.
    const b = parse(source).states.find((s) => s.id === 'b')!;
    expect(nodeIds(g)).toEqual([b.entity!.getUid()]);
  });
});
