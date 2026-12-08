/**
 * ssd T10: the two state builders named below are gone; core `GraphvizImageBuilder` writes every edge, and these
 * cases now pin core's DOT edges (`captureStatePasses`).
 *
 * G7 T12 — `Transition.direction` DOT edge reversal (formerly
 * `state-composite-pass.ts#addLevelEdges`/`#sweepOrphanEdges`, retired by
 * #334; now core `GraphvizImageBuilder`'s edges).
 *
 * jar's `CommandLinkStateCommon#executeArg`: `if (dir == Direction.LEFT ||
 * dir == Direction.UP) link = link.getInv();` — a `-left-`/`-up-` transition
 * (or a bare reverse arrow, `A <-- B`, whose `getDefaultDirection()` is
 * LEFT) has its DOT tail/head swapped so graphviz ranks the semantic TARGET
 * above the semantic SOURCE; `-right-`/`-down-` (and every un-hinted `-->`)
 * are left exactly as parsed. The drawn line is core `SvekEdge`'s (ssd T10),
 * which puts the head where the inverted link's decors say.
 *
 * Every AST here is parsed (cms T4: the inversion is the core link's own
 * `isInverted`, reached through `Transition.link`) with a dummy composite
 * (`state Dummy { state DummyInner }`), the shape the original builders needed
 * to reach the composite pipeline; every diagram now takes the core svek
 * driver, so the dummy no longer selects a pipeline and just adds a nested
 * pass beside the edges under test.
 *
 * @see ~/git/plantuml/.../statediagram/command/CommandLinkStateCommon.java#executeArg
 * @see ~/git/plantuml/.../abel/Link.java#getInv
 */
import { captureAstPasses } from '../../helpers/state-layout-capture.js';
import { describe, it, expect } from 'vitest';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import type { DotInputGraph, DotInputEdge } from '../../../src/core/graph-layout.js';

const measurer = new FormulaMeasurer();
const theme = defaultTheme;

function parsed(...lines: string[]): StateDiagramAST {
  const result = parseState({ lines } as unknown as Parameters<typeof parseState>[0]);
  if (!('states' in result)) throw new Error(`refused: ${JSON.stringify(result)}`);
  return result;
}

/** A nested composite beside the edges under test (once needed to reach the composite pipeline). */
const DUMMY_COMPOSITE = ['state Dummy {', 'state DummyInner', '}'];

/** The dummy composite, `A`, `B`, then `transition`. */
function withAB(transition: string): StateDiagramAST {
  return parsed(...DUMMY_COMPOSITE, 'state A', 'state B', transition);
}

/** Captures every `DotInputGraph` `layoutGraph()` receives; returns the
 *  LAST one (the top-level pass — `buildTopLevelPass`'s own doc comment:
 *  "dumped LAST, carrying nodesep/ranksep"). Every test in this file whose
 *  transition is declared in `ast.transitions` (the true top scope) has its
 *  edge land in this LAST graph; the "[*] -up-> Composite" (kotagu shape)
 *  test below instead searches `captureAllGraphs` — its transition is
 *  declared inside an AUTONOM composite's own scope, fired as an earlier,
 *  separate pass (the core driver's depth-first pass order). */
function captureTopLevelGraph(ast: StateDiagramAST): DotInputGraph {
  const captured = captureAllGraphs(ast);
  const last = captured[captured.length - 1];
  expect(last, 'expected at least one captured layout graph').toBeDefined();
  return last!;
}

/** Every `DotInputGraph` `layoutGraph()` received, in firing order (deepest
 *  autonom pass first, top-level pass last — `buildTopLevelPass`'s own doc
 *  comment). */
function captureAllGraphs(ast: StateDiagramAST): DotInputGraph[] {
  // ssd T10: core's passes, in state ids.
  return captureAstPasses(ast, () => layoutState(ast, theme, measurer));
}

function findEdge(graph: DotInputGraph, from: string, to: string): DotInputEdge | undefined {
  return graph.edges.find((e) => e.from === from && e.to === to);
}

// ---------------------------------------------------------------------------
// Un-hinted transitions — unchanged
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — un-hinted transition (no Transition.direction)', () => {
  const ast = (): StateDiagramAST => withAB('A --> B');

  it('emits the DOT edge in literal from->to order (not reversed)', () => {
    const graph = captureTopLevelGraph(ast());
    expect(findEdge(graph, 'A', 'B')).toBeDefined();
    expect(findEdge(graph, 'B', 'A')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// -up-> — reversed (jar: dir == Direction.UP -> link.getInv())
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — "-up->" transition (direction: "up")', () => {
  const ast = (): StateDiagramAST => withAB('A -up-> B');

  it('emits the DOT edge with tail/head swapped (B->A, not A->B)', () => {
    const graph = captureTopLevelGraph(ast());
    expect(findEdge(graph, 'B', 'A')).toBeDefined();
    expect(findEdge(graph, 'A', 'B')).toBeUndefined();
  });

  it('minlen is UNCHANGED by the swap (jar: LinkArg#getInv never touches length)', () => {
    const graph = captureTopLevelGraph(ast());
    const unreversed = withAB('A --> B');
    const unreversedGraph = captureTopLevelGraph(unreversed);
    expect(findEdge(graph, 'B', 'A')!.attributes?.minLen).toBe(findEdge(unreversedGraph, 'A', 'B')!.attributes?.minLen);
  });

  it('the target (B) is ranked above the source (A) — B.y < A.y', () => {
    const geo = layoutState(ast(), theme, measurer);
    const a = geo.states.find((s) => s.id === 'A');
    const b = geo.states.find((s) => s.id === 'B');
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(b!.y).toBeLessThan(a!.y);
  });
});

// ---------------------------------------------------------------------------
// -left-> — reversed (jar: dir == Direction.LEFT -> link.getInv())
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — "-left->" transition (direction: "left")', () => {
  const ast = (): StateDiagramAST => withAB('A -left-> B');

  it('emits the DOT edge with tail/head swapped (B->A, not A->B)', () => {
    const graph = captureTopLevelGraph(ast());
    expect(findEdge(graph, 'B', 'A')).toBeDefined();
    expect(findEdge(graph, 'A', 'B')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// -down-> / -right-> — NOT reversed (jar only inverts LEFT/UP)
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — "-down->"/"​-right->" are jar\'s no-op directions', () => {
  it('"-down->" leaves the DOT edge in literal from->to order', () => {
    const ast = withAB('A -down-> B');
    const graph = captureTopLevelGraph(ast);
    expect(findEdge(graph, 'A', 'B')).toBeDefined();
    expect(findEdge(graph, 'B', 'A')).toBeUndefined();
  });

  it('"-right->" leaves the DOT edge in literal from->to order', () => {
    const ast = withAB('A -right-> B');
    const graph = captureTopLevelGraph(ast);
    expect(findEdge(graph, 'A', 'B')).toBeDefined();
    expect(findEdge(graph, 'B', 'A')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Bare reverse arrow (`A <-- B`) — defaults to direction: 'left' (reversed)
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — bare reverse arrow default direction', () => {
  it('a Transition with direction: "left" from the parser\'s reverse-arrow default reverses the same way as an explicit "-left->"', () => {
    // `state-transitions.ts#parseTransitionLine`: `build(matchToRaw(rev,
    // true), 'left')` -- `A <-- B` parses to `{ from: 'B', to: 'A',
    // direction: 'left' }` (already semantic-order-resolved by the parser;
    // this test starts from that already-resolved shape, matching every
    // OTHER test in this file, which exercises `state-composite-pass.ts`
    // in isolation from the regex layer covered by `state-transitions
    // .test.ts`).
    const ast = withAB('A <-- B');
    const graph = captureTopLevelGraph(ast);
    expect(findEdge(graph, 'A', 'B')).toBeDefined();
    expect(findEdge(graph, 'B', 'A')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// crossStart/circleEnd decorations stay attached to their own entity
// regardless of the DOT-level swap
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Border-point-relevant shape (kotagu-43-miza629): `[*] -up-> Composite`
// ---------------------------------------------------------------------------

describe('state edges (former addLevelEdges) — "[*] -up-> Composite" (kotagu-43-miza629 shape)', () => {
  // Mirrors oracle/goldens/state/kotagu-43-miza629/input.puml's own
  // `CompositeState { ...; [*] -up-> SubComposite; ... }` shape: a `'[*]'`
  // transition, from the enclosing composite's OWN scope, targeting a
  // NESTED composite (SubComposite has real children, so it renders as a
  // `'cluster'` GeoSpec, not a leaf). jar's cached `svek-1.dot:24` emits
  // `zaent0003->sh0011` — SubComposite's own group-anchor node -> `[*]`'s
  // anchor, minlen=1 (`t.length=2` per CommandLinkStateCommon#executeArg:
  // UP does not force queue="-", so length is the real dash count).
  const ast = (): StateDiagramAST =>
    parsed('state CompositeState {', 'state SubComposite {', 'state Inner', '}', '[*] -up-> SubComposite', '}');

  it('reverses the DOT edge to SubComposite-anchor -> [*]-anchor (minlen=1)', () => {
    // CompositeState is its OWN autonom pass boundary (the core driver's pass order
    // fires it separately, deepest-first, BEFORE the outer top-level pass --
    // `buildTopLevelPass`'s own doc comment) -- the `[*] -up-> SubComposite`
    // edge lives in THAT pass's own captured graph, not the outermost one
    // (which only carries CompositeState's own resolved-autonom placeholder
    // node). Find it by shape across every captured pass.
    const graphs = captureAllGraphs(ast());
    const reversedEdge = graphs.flatMap((g) => g.edges).find((e) => e.to.includes('init') || e.from.includes('init'));
    expect(reversedEdge, 'expected exactly one edge touching the [*] anchor').toBeDefined();
    // jar-verified direction (`kotagu-43-miza629`'s cached `svek-1.dot:24`,
    // `zaent0003->sh0011`): the anchor for `[*]` (the SOURCE) is the DOT
    // HEAD (`.to`) once reversed -- SubComposite's own anchor (the TARGET)
    // is the DOT TAIL (`.from`).
    expect(reversedEdge!.to.includes('init')).toBe(true);
    expect(reversedEdge!.from.includes('init')).toBe(false);
    expect(reversedEdge!.attributes?.minLen).toBe(1);
  });
});
