/**
 * A `<style> arrow { FontSize N }` override on a state link label (T7).
 *
 * The label's ink is core `SvekEdge`'s own (ssd T10): `TextBlockMarged#drawU`
 * draws an `UEmpty` over the whole marged block (`klimt/shape/
 * TextBlockMarged.java:79-87`), which `LimitFinder#drawEmpty` folds
 * (`klimt/drawing/LimitFinder.java:159-162`); the core port is tested in core.
 */
import { describe, it, expect } from 'vitest';

import { layoutState } from '../../../src/diagrams/state/layout.js';
import { renderState } from '../../../src/diagrams/state/renderer.js';
import { assembleSvg } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { resolveArrowLabelFont } from '../../../src/core/arrow-label-font.js';
import { parseStyleBlock } from '../../../src/core/skinparam.js';
import { applyStyleMap } from '../../../src/core/style-map-theme.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import type { Theme } from '../../../src/core/theme.js';
import { captureStateLayout, captureStatePasses } from '../../helpers/state-layout-capture.js';

const SOURCE = '@startuml\n<style>\narrow {\n  FontSize 20\n}\n</style>\nstate A\nstate B\nA --> B : trigger\n@enduml';

/**
 * T7/D4: a `<style> arrow { FontSize N }` override reaches both the DOT label
 * box the core driver lays out and the label core `SvekEdge` draws (ssd T10),
 * from the one resolved font (D4's "layout and ink never disagree" bar). No
 * fixture in the corpus carries this override -- this is the only coverage.
 */
describe('state engine — <style> arrow { FontSize 20 } reaches both the DOT box and the SVG font (T7)', () => {
  const theme = applyStyleMap(parseStyleBlock('arrow {\n  FontSize 20\n}'), defaultTheme, 'state');

  /** ssd T8: the flat layout reads the parsed `StateDiagram` (core driver), so the AST and theme come from a parse
   *  of the same override, whose `<style>` also reaches the core link label's font. */
  function parsed(): { ast: StateDiagramAST; theme: Theme } {
    const cap = captureStateLayout(SOURCE)!;
    expect(resolveArrowLabelFont(cap.theme).size).toBe(20);
    return { ast: cap.ast, theme: cap.theme };
  }

  it('resolves to size 20, not the bare ARROW_LABEL_FONT_SIZE default (13)', () => {
    expect(resolveArrowLabelFont(theme).size).toBe(20);
  });

  it('the DOT box the core driver lays out is the jar box of the size-20 label', () => {
    const [pass] = captureStatePasses(SOURCE, new DeterministicMeasurer());
    const attrs = pass!.edges.find((e) => e.attributes?.label === 'trigger')!.attributes!;
    // The jar's `svek-1.dot`: `WIDTH="58" HEIGHT="22"` (13pt would give a height of 15).
    expect([attrs.labelWidth, attrs.labelHeight]).toEqual([58, 22]);
  });

  it('the SVG <text> (renderState -> core SvekEdge) draws the label at the SAME resolved size, from the SAME geometry the DOT box test used', () => {
    const measurer = new DeterministicMeasurer();
    const { ast, theme } = parsed();
    const geo = layoutState(ast, theme, measurer);
    const svg = assembleSvg(renderState(geo, theme));
    expect(svg).toContain('trigger');
    const fontSize = /<text[^>]*font-size="(\d+)"[^>]*>trigger<\/text>/.exec(svg)?.[1];
    expect(fontSize).toBe('20');
  });
});
