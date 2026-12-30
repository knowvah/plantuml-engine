/**
 * #302: `Cluster#drawUState`, the frame of a composite state its pass draws as a cluster — a `RoundedContainer`, the
 * title where graphviz placed it, the state's description under the name zone, and the history symbol.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:482-543
 */
import { describe, expect, it } from 'vitest';
import { HColors } from '../../../../src/core/klimt/color/HColors.js';
import { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import { HorizontalAlignment } from '../../../../src/core/klimt/geom/HorizontalAlignment.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import { UStroke } from '../../../../src/core/klimt/UStroke.js';
import { UTranslate } from '../../../../src/core/klimt/UTranslate.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import {
  drawUState,
  type ClusterStateFrame,
  type ClusterStateInfo,
} from '../../../../src/core/svek/cluster-draw-state.js';
import { ENTITY_IMAGE_MARGIN as MARGIN } from '../../../../src/core/svek/IEntityImage.js';
import { record } from '../../../helpers/recording-ugraphic.js';

const MEASURER = new DeterministicMeasurer();
const BOX = { x: 10, y: 20, width: 100, height: 80 };
const TITLE = { width: 40, height: 14 };
const ATTRIBUTE = { width: 60, height: 20 };
const TITLE_Y = 25;
const NAME_HEIGHT = TITLE.height + MARGIN;
const RED = HColorSimple.create({ r: 255, g: 0, b: 0, a: 255 });

/** A block that draws one rectangle of its own size, so the log shows where it was drawn. */
function block(dim: { width: number; height: number }): TextBlock {
  return {
    calculateDimension: () => new XDimension2D(dim.width, dim.height),
    drawU: (ug) => ug.draw(URectangle.build(dim.width, dim.height)),
  };
}

function frame(over: Partial<ClusterStateFrame> = {}): ClusterStateFrame {
  return {
    geometry: { position: new UTranslate(BOX.x, BOX.y), width: BOX.width, height: BOX.height },
    title: block(TITLE),
    titleHorizontalAlignment: HorizontalAlignment.CENTER,
    rounded: 12.5,
    shadowing: 0,
    ...over,
  };
}

function info(over: Partial<ClusterStateInfo> = {}): ClusterStateInfo {
  return {
    attribute: block(ATTRIBUTE),
    borderColor: HColors.BLACK,
    backs: { north: RED, center: RED, south: RED },
    stroke: UStroke.withThickness(1.5),
    titleY: TITLE_Y,
    withSymbol: false,
    ...over,
  };
}

type Draw = { draw: string; chain: readonly string[] };
const drawsOf = (f: ClusterStateFrame, s: ClusterStateInfo): Draw[] =>
  record(MEASURER, (ug) => drawUState(ug, f, s)).filter((e): e is Draw => 'draw' in e);
/** Where a draw landed: the sum of the translates on its chain. */
function at(d: Draw): { x: number; y: number } {
  let [x, y] = [0, 0];
  for (const c of d.chain) {
    const m = /^translate\((-?[\d.]+),(-?[\d.]+)\)$/.exec(c);
    if (m !== null) [x, y] = [x + Number(m[1]), y + Number(m[2])];
  }
  return { x, y };
}
const titleOf = (log: Draw[]) => log.find((d) => d.draw === `URectangle(${TITLE.width},${TITLE.height})`);
const attributeOf = (log: Draw[]) => log.find((d) => d.draw === `URectangle(${ATTRIBUTE.width},${ATTRIBUTE.height})`);

describe('drawUState', () => {
  it('draws the container at the cluster, with a description band of the attribute plus MARGIN', () => {
    const log = drawsOf(frame(), info());
    const band = log.find((d) => d.draw === `URectangle(${BOX.width},${ATTRIBUTE.height + MARGIN})`)!;
    // `RoundedContainer#drawCenter` draws the band under the name zone (`RoundedContainer.java:113-118`).
    expect(at(band)).toEqual({ x: BOX.x, y: BOX.y + NAME_HEIGHT });
    const outline = log.find((d) => d.draw === `URectangle(${BOX.width},${BOX.height})`)!;
    expect(at(outline)).toEqual({ x: BOX.x, y: BOX.y });
  });

  it('centres the title in the cluster width at the title y (`Cluster.java:529-532`)', () => {
    expect(at(titleOf(drawsOf(frame(), info()))!)).toEqual({
      x: BOX.x + (BOX.width - TITLE.width) / 2,
      y: TITLE_Y,
    });
  });

  it('puts a left title MARGIN in, and a right one MARGIN from the far edge', () => {
    const left = frame({ titleHorizontalAlignment: HorizontalAlignment.LEFT });
    const right = frame({ titleHorizontalAlignment: HorizontalAlignment.RIGHT });
    expect(at(titleOf(drawsOf(left, info()))!)).toEqual({ x: BOX.x + MARGIN, y: TITLE_Y });
    expect(at(titleOf(drawsOf(right, info()))!)).toEqual({
      x: BOX.x + BOX.width - TITLE.width - MARGIN,
      y: TITLE_Y,
    });
  });

  it('draws no title for a cluster graphviz placed no title table for (`xyTitle == null`)', () => {
    expect(titleOf(drawsOf(frame(), info({ titleY: undefined })))).toBeUndefined();
  });

  it('draws the description MARGIN in and half a MARGIN under the name zone (`Cluster.java:534-536`)', () => {
    expect(at(attributeOf(drawsOf(frame(), info()))!)).toEqual({
      x: BOX.x + MARGIN,
      y: BOX.y + NAME_HEIGHT + MARGIN / 2,
    });
  });

  it('draws neither a description nor its band when the description is empty', () => {
    const log = drawsOf(frame(), info({ attribute: block({ width: 0, height: 0 }) }));
    expect(log.map((d) => d.draw)).toEqual([
      'UPath',
      'UPath',
      `URectangle(${BOX.width},${BOX.height})`,
      `ULine(${BOX.width},0)`,
      `URectangle(${TITLE.width},${TITLE.height})`,
    ]);
  });

  it('draws the history symbol in the border colour at the bottom right corner (`Cluster.java:538-541`)', () => {
    const plain = drawsOf(frame(), info());
    const withSymbol = drawsOf(frame(), info({ withSymbol: true, borderColor: RED }));
    const symbol = withSymbol.slice(plain.length);
    expect(symbol.map((d) => d.draw)).toEqual(['UEllipse(6,6)', 'UEllipse(6,6)', 'ULine(3,0)']);
    // `EntityImageState#drawSymbol`: the first circle sits 22 left of and 10 above the corner
    // (`EntityImageState.java:162-170`), each ellipse drawn from its top-left.
    expect(at(symbol[0]!)).toEqual({ x: BOX.x + BOX.width - 22, y: BOX.y + BOX.height - 10 });
    for (const d of symbol) expect(d.chain[0]).toBe('fore(#FF0000)');
  });

  it('draws nothing for a cluster of width 0 (`Cluster.java:509-512`)', () => {
    const empty = { position: new UTranslate(BOX.x, BOX.y), width: 0, height: BOX.height };
    expect(drawsOf(frame({ geometry: empty }), info())).toEqual([]);
  });
});
