/**
 * Unit tests for the south-cap OPACITY GATE — SI31 T4 (G5), the half that
 * decides whether `layout-ink-extent.ts#addSouthCapInk`'s 1 px applies at
 * all. See `StateNodeGeo.southCapInk`'s own doc comment (state-geo-types.ts)
 * for the full jar derivation.
 *
 * `Cluster.java:459-471` resolves `southBackcolor` from an explicit
 * `ColorType.BACK` override on the group, else the
 * `stateDiagram.state.body` style bucket, which
 * `~/git/plantuml/src/main/resources/skin/plantuml.skin:266-271` defaults to
 * `transparent`. `StyleAtomTrie#findMatching`
 * (`~/git/plantuml/.../style/StyleAtomTrie.java:123-137`) admits any
 * declaration whose style names are a SUBSET of that query's
 * `{root, element, stateDiagram, state, body}` — which is why a `state`- or
 * `stateDiagram`-scoped user declaration reaches the SOUTH cap, not just the
 * north/centre bands.
 *
 * The default-skin case (no background set anywhere) is the one SI29 T9
 * regressed by folding the +1 unconditionally, so it is asserted first and
 * asserted as an ABSENT field, not merely a falsy one.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

// ssq T8: the south zone's colour is the entity's merged `body` style (`InnerStateAutonom.java:106-118`,
// `Cluster.java:459-471`), so the gate is read through the parse. The cap adds one px to the SVG height when it
// draws (`LimitFinder#drawUPath`'s uninset max-Y), so each case is the height against the same diagram with a
// transparent body.
const TRANSPARENT = ['<style>', 'stateDiagram {', 'body {', 'BackGroundColor transparent', '}', '}', '</style>'];

function heightOf(lines: readonly string[], composite = 'state C {'): number {
  const source = [
    '@startuml',
    ...lines,
    composite,
    'state m',
    'state n',
    'm --> n',
    '}',
    'state X',
    'X --> m',
    '@enduml',
  ].join('\n');
  const svg = renderSync(source, withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer() }));
  return Number(/height="(\d+)px"/.exec(svg)![1]);
}

/** One more px than the same diagram with a transparent body: the cap's ink. */
function capInk(lines: readonly string[], composite?: string, shared: readonly string[] = []): boolean {
  // The baseline keeps what the case holds apart from the south colour (`shared`) and draws a plain composite.
  const base = heightOf([...shared, ...TRANSPARENT]);
  const height = heightOf([...shared, ...lines], composite);
  expect(height - base).toBeGreaterThanOrEqual(0);
  return height - base === 1;
}

const styleLines = (...rules: string[]): string[] => ['<style>', ...rules, '</style>'];

describe('south-cap gate — the transparent default (plantuml.skin:266-271)', () => {
  it('leaves the height alone on a default-skin composite', () => {
    expect(heightOf([])).toBe(heightOf(TRANSPARENT));
  });

  it('adds nothing when only RoundCorner is set (T9 ruled RoundCorner out as the gate)', () => {
    expect(capInk(styleLines('stateDiagram {', 'RoundCorner 2', '}'))).toBe(false);
  });

  it('adds nothing when a tier resolves to an explicitly transparent colour', () => {
    // `HColorSimple#isTransparent()` — `RoundedSouth.drawU:66-67` still early-returns, so no cap and no extra ink.
    expect(capInk(styleLines('state {', 'BackGroundColor transparent', '}'))).toBe(false);
  });
});

describe('south-cap gate — a resolved, non-transparent south', () => {
  it('fires for the bare `state`/`stateDiagram` BackGroundColor bucket', () => {
    expect(capInk(styleLines('state {', 'BackGroundColor cyan', '}'))).toBe(true);
  });

  it('fires for an explicit `ColorType.BACK` inline override on the group', () => {
    expect(capInk([], 'state C #yellow {')).toBe(true);
  });

  it('fires for `skinparam stateBackgroundColor<<stereo>>`, keyed lowercased', () => {
    const lines = ['skinparam stateBackgroundColor<<statemachine>> LightYellow'];
    expect(capInk(lines, 'state C <<statemachine>> {')).toBe(true);
    // …and not for a composite carrying a DIFFERENT stereotype.
    expect(capInk(lines, 'state C <<other>> {')).toBe(false);
  });

  it('fires for the universal `skin <name>`/`root {}`/`element {}` cascade', () => {
    // `rose.skin:13`'s `root { BackGroundColor #FEFECE }` reaches the body query because rose.skin declares no
    // `state.body` bucket at all and `TitledDiagram#loadSkin:167` REPLACES the whole style builder. The ink is not at
    // the diagram's max Y under rose's own strokes, so the south path itself is the observable.
    const bodyPaths = (lines: readonly string[]): number => {
      const source = [
        '@startuml',
        ...lines,
        'state C {',
        'state m',
        'state n',
        'm --> n',
        '}',
        'state X',
        'X --> m',
        '@enduml',
      ];
      const svg = renderSync(source.join('\n'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer() }));
      return (svg.match(/<path d="M7,[\d.]+ L[\d.]+,[\d.]+ L[\d.]+,[\d.]+ A/g) ?? []).length;
    };
    expect(bodyPaths(['skin rose'])).toBe(1);
    expect(bodyPaths(['skin rose', ...TRANSPARENT])).toBe(0);
  });
});

describe('south-cap gate — RoundedSouth.drawU`s `rounded == 0` branch', () => {
  it('does not fire at RoundCorner 0 (URectangle, hence drawRectangle`s -1 inset)', () => {
    expect(capInk([], 'state C #yellow {', styleLines('stateDiagram {', 'RoundCorner 0', '}'))).toBe(false);
  });

  it('does not fire under strictuml, which forces rounded to 0 (Cluster.java:323-324)', () => {
    expect(capInk(['skinparam style strictuml', ...styleLines('state {', 'BackGroundColor cyan', '}')])).toBe(false);
  });
});
