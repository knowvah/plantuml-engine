/**
 * `state-svek-caller-theme.ts#withCallerArrowLooks`: the ssq D4 caller tier on a state line's core input. Without a
 * caller theme the inputs are core's, the same map; under one a line takes the look's paint and label font, and a
 * link's own colour still wins (`SvekEdge.java:884-905`).
 */
import { describe, expect, it } from 'vitest';

import { HColorSimple } from '../../../src/core/klimt/color/HColorSimple.js';
import { DiagramType as UpstreamDiagramType } from '../../../src/core/diagram-type-set.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { withCallerTheme } from '../../../src/core/style-caller-theme.js';
import { darkTheme } from '../../../src/core/theme.js';
import type { SvekEdgeInput } from '../../../src/core/svek/SvekEdge.js';
import type { EdgeTextContext } from '../../../src/core/svek/svek-edge-texts.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { withCallerArrowLooks } from '../../../src/diagrams/state/state-svek-caller-theme.js';
import { captureStateLayout } from '../../helpers/state-layout-capture.js';

/** `A --> B` keeps the arrow style; `B -[#red]-> C` carries its own colour. */
const SOURCE = '@startuml\nstate A\nstate B\nstate C\nA --> B : go\nB -[#FF0000]-> C\n@enduml';
const OWN_COLOR = '#FF0000';
/** The `dark` caller theme's arrow line colour, the legacy value its tier keeps (drawn `#CCC`, `state-arrow-style.test.ts`). */
const DARK_LINE = '#CCCCCC';

function setup() {
  const cap = captureStateLayout(SOURCE)!;
  const measurer = new DeterministicMeasurer();
  const lines = layoutState(cap.ast, cap.theme, measurer).flatLines!;
  const ctx: EdgeTextContext = {
    diagramType: UpstreamDiagramType.STATE,
    skinParam: cap.ast.diagram!.getSkinParam(),
    stringBounder: new MeasurerStringBounder(measurer),
  };
  return { cap, inputs: lines.inputs, ctx };
}

function byTarget(inputs: ReadonlyMap<unknown, SvekEdgeInput>, ast: ReturnType<typeof setup>['cap']['ast']) {
  const out = new Map<string, SvekEdgeInput>();
  for (const [line, input] of inputs as ReadonlyMap<{ getLink(): unknown }, SvekEdgeInput>) {
    const t = ast.transitions.find((tr) => tr.link === line.getLink())!;
    out.set(t.to, input);
  }
  return out;
}

describe('withCallerArrowLooks', () => {
  it('answers the inputs themselves without a caller theme', () => {
    const { cap, inputs, ctx } = setup();
    expect(withCallerArrowLooks(inputs, cap.ast, cap.theme, ctx)).toBe(inputs);
  });

  it('paints a line the caller look, and leaves a link its own colour', () => {
    const { cap, inputs, ctx } = setup();
    const looked = byTarget(withCallerArrowLooks(inputs, cap.ast, withCallerTheme(darkTheme, 'dark'), ctx), cap.ast);
    const plain = byTarget(inputs, cap.ast);
    expect(looked.get('B')!.color).toBe(DARK_LINE);
    expect(plain.get('B')!.color).not.toBe(DARK_LINE);
    expect(looked.get('C')!.color).toBe(plain.get('C')!.color);
    const own = plain.get('C')!.color;
    expect(own instanceof HColorSimple ? own.asPaint() : own).toBe(OWN_COLOR);
  });

  it('rebuilds a labelled line its label block, and leaves an unlabelled line without one', () => {
    const { cap, inputs, ctx } = setup();
    const looked = byTarget(withCallerArrowLooks(inputs, cap.ast, withCallerTheme(darkTheme, 'dark'), ctx), cap.ast);
    const plain = byTarget(inputs, cap.ast);
    expect(looked.get('B')!.label?.block).toBeDefined();
    expect(looked.get('B')!.label?.block).not.toBe(plain.get('B')!.label?.block);
    expect(looked.get('C')!.label?.block).toBe(plain.get('C')!.label?.block);
  });
});
