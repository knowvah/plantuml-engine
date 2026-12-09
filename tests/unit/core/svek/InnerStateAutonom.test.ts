/**
 * ssd T4: core `InnerStateAutonom` answers the dimension and child offset state's copy
 * (`state-composite-sizing.ts#measureAutonomWrapper`) answers for every composite in the state goldens, given the
 * same child image size; and draws as `InnerStateAutonom.java:130-170` does.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/InnerStateAutonom.java:64-213
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { UEllipse } from '../../../../src/core/klimt/shape/UEllipse.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { InnerStateAutonom } from '../../../../src/core/svek/InnerStateAutonom.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import type { SvekNodeImage } from '../../../../src/core/svek/SvekNode.js';
import type { State } from '../../../../src/diagrams/state/ast.js';
import { clusterFonts, clusterStyleOf } from '../../../../src/diagrams/state/state-cluster-style.js';
import { measureAutonomWrapper } from '../../../../src/diagrams/state/state-composite-sizing.js';
import { recordWithGroups as record, type RecordedEvent } from '../../../helpers/recording-ugraphic.js';
import { captureStateLayout, type StateLayoutCapture } from '../../../helpers/state-layout-capture.js';

/** The recorded events that drew a shape. */
const isDraw = (e: RecordedEvent): e is Extract<RecordedEvent, { draw: string }> => 'draw' in e;

const GOLDENS = join(import.meta.dirname, '../../../../oracle/goldens/state');
/** A child image size no state sizer answers. */
const CHILD = { width: 123.5, height: 77.25 };
const MEASURER = new DeterministicMeasurer();

function childImage(drawn: string[] = []): SvekNodeImage {
  return {
    calculateDimension: () => new XDimension2D(CHILD.width, CHILD.height),
    drawU: (ug) => {
      drawn.push('child');
      ug.draw(UEllipse.build(1, 2));
    },
    getShapeType: () => ShapeType.RECTANGLE,
    getShield: () => Margins.NONE,
    getOverscanX: () => 0,
    isHidden: () => true,
  };
}

function composites(states: readonly State[], out: State[] = []): State[] {
  for (const s of states) {
    composites(s.children, out);
    for (const region of s.concurrentRegions) composites(region, out);
    if (s.children.length > 0 || s.concurrentRegions.length > 0) out.push(s);
  }
  return out;
}

function compositeGoldens(): Array<{ slug: string; cap: StateLayoutCapture }> {
  const out: Array<{ slug: string; cap: StateLayoutCapture }> = [];
  for (const slug of readdirSync(GOLDENS)) {
    const file = join(GOLDENS, slug, 'input.puml');
    if (!existsSync(file)) continue;
    const cap = captureStateLayout(readFileSync(file, 'utf8'));
    if (cap !== undefined && composites(cap.ast.states).length > 0) out.push({ slug, cap });
  }
  return out;
}

function imageOf(cap: StateLayoutCapture, s: State, child = childImage()): InnerStateAutonom {
  return new InnerStateAutonom(child, s.entity!, cap.ast.diagram!.getSkinParam());
}

describe('InnerStateAutonom over the state goldens', () => {
  const goldens = compositeGoldens();

  it('has composite goldens to compare', () => {
    expect(goldens.length).toBeGreaterThan(80);
  });

  for (const { slug, cap } of goldens) {
    it(`${slug}: each composite's dimension and child offset are measureAutonomWrapper's`, () => {
      const sb = new MeasurerStringBounder(cap.measurer);
      for (const s of composites(cap.ast.states)) {
        const fonts = clusterFonts(clusterStyleOf(s, cap.theme, true), cap.theme);
        const want = measureAutonomWrapper(s, CHILD, cap.theme, cap.measurer, fonts);
        const image = imageOf(cap, s);
        const dim = image.calculateDimension(sb);
        expect([dim.getWidth(), dim.getHeight(), image.getSpaceYforURL(sb)], `${slug} ${s.id}`).toEqual([
          want.width,
          want.height,
          want.childOffset.y,
        ]);
      }
    });
  }
});

describe('InnerStateAutonom members', () => {
  const plain = captureStateLayout('@startuml\nstate S {\n  state A\n}\n@enduml')!;
  const withBody = captureStateLayout('@startuml\nstate S {\n  state A\n}\nS : first line\nS : second\n@enduml')!;
  const sb = new MeasurerStringBounder(MEASURER);

  it('moves the child down by the description and its margin when the composite has a body', () => {
    const s0 = plain.ast.states[0]!;
    const s1 = withBody.ast.states[0]!;
    const fonts = clusterFonts(clusterStyleOf(s1, withBody.theme, true), withBody.theme);
    const want = measureAutonomWrapper(s1, CHILD, withBody.theme, MEASURER, fonts);
    const attr = s1.entity!.getStateDescription(withBody.ast.diagram!.getSkinParam()).calculateDimension(sb);
    expect(imageOf(withBody, s1).getSpaceYforURL(sb)).toBe(want.childOffset.y);
    // `marginForFields` (MARGIN, 5) plus the description's height (`InnerStateAutonom.java:174-177`).
    expect(imageOf(withBody, s1).getSpaceYforURL(sb) - imageOf(plain, s0).getSpaceYforURL(sb)).toBe(
      attr.getHeight() + 5,
    );
  });

  it('answers the upstream constants and the child hidden flag', () => {
    const image = imageOf(plain, plain.ast.states[0]!);
    expect(image.getShapeType()).toBe(ShapeType.ROUND_RECTANGLE);
    expect(image.getShield(sb)).toBe(Margins.NONE);
    expect(image.getOverscanX(sb)).toBe(0);
    expect(image.getBackcolor()).toBeUndefined();
    expect(image.isHidden()).toBe(true);
  });

  it('draws the frame, the name, then the child at (MARGIN, getSpaceYforURL) inside the entity group', () => {
    const s = withBody.ast.states[0]!;
    const drawn: string[] = [];
    const image = imageOf(withBody, s, childImage(drawn));
    const log = record(MEASURER, (ug) => image.drawU(ug));
    const spaceY = image.getSpaceYforURL(sb);
    const total = image.calculateDimension(sb);
    const attr = s.entity!.getStateDescription(withBody.ast.diagram!.getSkinParam()).calculateDimension(sb);
    // `getSpaceYforURL` = nameHeight + MARGIN + attr + MARGIN_LINE (`InnerStateAutonom.java:172-179`).
    const descriptionHeight = attr.getHeight() + 5;
    const nameHeight = spaceY - descriptionHeight - 5;
    expect(log[0]).toEqual({ startGroup: 'entity_S' });
    expect(log.at(-1)).toEqual({ closeGroup: true });
    expect(drawn).toEqual(['child']);
    const child = log.filter(isDraw).find((e) => e.draw === 'UEllipse(1,2)')!;
    expect(child.chain).toEqual([`translate(5,${String(spaceY)})`]);
    const lines = log.filter(isDraw).filter((e) => e.draw === `ULine(${String(total.getWidth())},0)`);
    // The divider under the name and the one under the description (`RoundedContainer.java:96-100`).
    expect(lines).toHaveLength(2);
    expect(lines.map((l) => l.chain.at(-1))).toEqual([
      `translate(0,${String(nameHeight)})`,
      `translate(0,${String(nameHeight + descriptionHeight)})`,
    ]);
  });

  it('draws the OO symbol at the bottom-right corner for an o-o stereotype', () => {
    const oo = captureStateLayout('@startuml\nstate S <<O-O>> {\n  state A\n}\n@enduml')!;
    const image = imageOf(oo, oo.ast.states[0]!);
    const total = image.calculateDimension(sb);
    const log = record(MEASURER, (ug) => image.drawU(ug));
    const rings = log.filter(isDraw).filter((e) => e.draw === 'UEllipse(6,6)');
    // `EntityImageState.java:175-179`: x - (4*3 + 3 + 7), y - (2*3 + 4), then the second ring 3 + 6 right.
    const x = total.getWidth() - 22;
    const y = total.getHeight() - 10;
    expect(rings.map((r) => r.chain.at(-1))).toEqual([
      `translate(${String(x)},${String(y)})`,
      `translate(${String(x + 9)},${String(y)})`,
    ]);
  });
});
