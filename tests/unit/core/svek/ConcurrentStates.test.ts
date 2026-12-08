/**
 * ssd T4: core `ConcurrentStates` stacks its regions as state's copy (`state-composite-sizing.ts#
 * stackConcurrentRegions`) does, and draws each separator where `Separator#drawSeparator` puts it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ConcurrentStates.java:55-165
 */
import { describe, expect, it } from 'vitest';
import { IllegalArgumentException } from '../../../../src/core/real/AbstractReal.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { UEllipse } from '../../../../src/core/klimt/shape/UEllipse.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { ConcurrentStates, separatorFromChar, Separator } from '../../../../src/core/svek/ConcurrentStates.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import type { SvekNodeImage } from '../../../../src/core/svek/SvekNode.js';
import { stackConcurrentRegions } from '../../../../src/diagrams/state/state-composite-sizing.js';
import { record, type RecordedEvent } from '../../../helpers/recording-ugraphic.js';
import { captureStateLayout } from '../../../helpers/state-layout-capture.js';

/** The recorded events that drew a shape. */
const isDraw = (e: RecordedEvent): e is Extract<RecordedEvent, { draw: string }> => 'draw' in e;

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);
const REGIONS = [
  { width: 40, height: 30 },
  { width: 47.5, height: 41 },
  { width: 33, height: 52.25 },
];

function region(d: { width: number; height: number }, i: number): SvekNodeImage {
  return {
    calculateDimension: () => new XDimension2D(d.width, d.height),
    drawU: (ug) => ug.draw(UEllipse.build(i + 1, i + 1)),
    getShapeType: () => ShapeType.RECTANGLE,
    getShield: () => Margins.NONE,
    getOverscanX: () => 0,
    isHidden: () => false,
  };
}

const CAP = captureStateLayout('@startuml\nstate S {\n  state A\n  --\n  state B\n}\n@enduml')!;
const SKIN = CAP.ast.diagram!.getSkinParam();

function concurrent(sep: string): ConcurrentStates {
  return new ConcurrentStates(REGIONS.map(region), sep, SKIN, undefined);
}

describe('ConcurrentStates', () => {
  it('stacks `--` regions as stackConcurrentRegions HORIZONTAL does', () => {
    const want = stackConcurrentRegions(REGIONS, 'HORIZONTAL');
    const dim = concurrent('-').calculateDimension(SB);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([want.width, want.height]);
    expect([want.width, want.height]).toEqual([47.5, 123.25]);
  });

  it('lays `||` regions side by side as stackConcurrentRegions VERTICAL does', () => {
    const want = stackConcurrentRegions(REGIONS, 'VERTICAL');
    const dim = concurrent('|').calculateDimension(SB);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([want.width, want.height]);
    expect([want.width, want.height]).toEqual([120.5, 52.25]);
  });

  it('draws a dashed separator after every region but the last, spanning the whole plus DASH', () => {
    const log = record(MEASURER, (ug) => concurrent('-').drawU(ug));
    const seps = log.filter(isDraw).filter((e) => e.draw.startsWith('ULine'));
    // `ConcurrentStates.java:93-97`: `UStroke(8, 10, 1.5)`, `hline(width + 8)`, after `move(dim)` per region.
    expect(seps.map((s) => s.draw)).toEqual(['ULine(55.5,0)', 'ULine(55.5,0)']);
    expect(seps.map((s) => s.chain.filter((c) => c.startsWith('translate')))).toEqual([
      ['translate(0,30)'],
      ['translate(0,30)', 'translate(0,41)'],
    ]);
    expect(seps[0]!.chain.at(-1)).toBe('stroke(8,10,1.5)');
    const drawnRegions = log.filter(isDraw).filter((e) => e.draw.startsWith('UEllipse'));
    expect(drawnRegions).toHaveLength(3);
  });

  it('draws `||` separators vertically, the total height plus DASH long', () => {
    const log = record(MEASURER, (ug) => concurrent('|').drawU(ug));
    const seps = log.filter(isDraw).filter((e) => e.draw.startsWith('ULine'));
    expect(seps.map((s) => s.draw)).toEqual(['ULine(0,60.25)', 'ULine(0,60.25)']);
  });

  it('answers the upstream constants and the skin param background', () => {
    const image = concurrent('|');
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE);
    expect(image.getShield(SB)).toBe(Margins.NONE);
    expect(image.getOverscanX(SB)).toBe(0);
    expect(image.isHidden()).toBe(false);
    expect(image.getBackcolor()).toEqual(SKIN.getBackgroundColor());
  });

  it('reads the separator character as upstream does', () => {
    expect(separatorFromChar('|')).toBe(Separator.VERTICAL);
    expect(separatorFromChar('-')).toBe(Separator.HORIZONTAL);
    expect(() => separatorFromChar('x')).toThrow(IllegalArgumentException);
    expect(() => separatorFromChar('x')).toThrow('concurrent separator x');
  });
});
