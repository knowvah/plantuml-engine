/**
 * SquareRenderer — a square pie (a waffle chart): a grid of 10 x 10 cells, each slice taking a number of cells
 * proportional to its share. The cells are filled in the order of the values, row by row from the top left. The names,
 * with what `labels` and `percent` ask, are written in the legend, on the right unless another position is given.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/chart/SquareRenderer.java
 */
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { XDimension2D } from '../../core/klimt/geom/XDimension2D.js';
import { URectangle } from '../../core/klimt/shape/URectangle.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { Style } from '../../core/style/Style.js';
import type { HColor } from '../../core/style/Value.js';
import { ChartLegendBlock } from './ChartLegendBlock.js';
import { LegendPosition } from './chart-modes.js';
import type { SkinParam } from '../../core/skin/SkinParam.js';
import {
  asNullable,
  back,
  fore,
  getDefaultColor,
  getSquareStyleQuery,
  lineColorOf,
  lineThicknessOf,
  stereotypedStyle,
} from './ChartStyles.js';
import type { PieChart } from './PieChart.js';
import { drawPolarFrame, polarDimension, type Bounds } from './PieRenderer.js';

/** @see SquareRenderer.java:61 */
const SIDE = 10;
/** @see SquareRenderer.java:62 */
const CELL = 26;
/** @see SquareRenderer.java:63 */
const GAP = 2;
/** @see SquareRenderer.java:130-132 */
const GRID_SIZE = SIDE * CELL + (SIDE - 1) * GAP;
/** The grid's box from its own top left corner; `MARGIN` and `LEGEND_MARGIN` are the pie's (`:64-65`). */
const GRID_BOUNDS: Bounds = [0, 0, GRID_SIZE, GRID_SIZE];

/**
 * The number of cells of each slice, out of `count`, by the largest remainder method: each slice first gets the whole
 * part of its share, and the cells left go to the largest fractional parts, the first slice winning a tie. A slice can
 * get no cell.
 * @see SquareRenderer.java:93-114
 */
export function getCells(pie: PieChart, count: number): number[] {
  const shares = pie.getSlices().map((slice) => (count * slice.value) / pie.getTotal());
  const result = shares.map(Math.floor);
  const remainders = shares.map((share, i) => share - result[i]!);
  for (let left = count - result.reduce((sum, n) => sum + n, 0); left > 0; left--) {
    const best = remainders.reduce((at, remainder, i) => (remainder > remainders[at]! ? i : at), 0);
    result[best]!++;
    remainders[best] = -1;
  }
  return result;
}

export class SquareRenderer {
  private readonly legendPosition: LegendPosition;
  private readonly style: Style;
  private readonly colors: readonly HColor[];
  private readonly cells: readonly number[];

  /** @see SquareRenderer.java:74-91 */
  constructor(
    private readonly skinParam: SkinParam,
    private readonly pie: PieChart,
  ) {
    const position = pie.getLegendPosition();
    this.legendPosition = position === LegendPosition.NONE ? LegendPosition.RIGHT : position;
    const series = pie.getSeries();
    this.style = stereotypedStyle(getSquareStyleQuery(), series, skinParam);
    this.colors = pie
      .getSlices()
      .map((slice) => series.getItemColor(slice.index) ?? getDefaultColor(slice.index, skinParam));
    this.cells = getCells(pie, SIDE * SIDE);
  }

  /** @see SquareRenderer.java:116-128 */
  private getLegend(): ChartLegendBlock {
    const legend = new ChartLegendBlock(this.skinParam, this.legendPosition);
    for (const [i, slice] of this.pie.getSlices().entries()) {
      const texts = [slice.name, this.pie.getLabel(slice)].filter((text) => text !== undefined);
      if (texts.length > 0) legend.add(texts.join(' '), this.colors[i]!);
    }
    return legend;
  }

  /** The same body as the pie's, the grid standing for the circle. @see SquareRenderer.java:134-146 */
  calculateDimension(stringBounder: StringBounder): XDimension2D {
    return polarDimension(GRID_BOUNDS, this.getLegend().calculateDimension(stringBounder), this.legendPosition);
  }

  /** The same body as the pie's, the grid standing for the circle. @see SquareRenderer.java:148-185 */
  drawU(ug: UGraphic): void {
    const layout = {
      bounds: GRID_BOUNDS,
      dim: this.calculateDimension(ug.getStringBounder()),
      position: this.legendPosition,
    };
    this.drawCells(drawPolarFrame(ug, layout, this.getLegend()));
  }

  /** @see SquareRenderer.java:187-201 */
  private drawCells(ug: UGraphic): void {
    const lineColor = asNullable(lineColorOf(this.style, this.skinParam));
    const thickness = lineThicknessOf(this.style);
    let cell = 0;
    for (const [i, count] of this.cells.entries()) {
      const color = this.colors[i]!;
      const ugCell = ug
        .apply(back(color))
        .apply(fore(lineColor ?? color))
        .apply(UStroke.withThickness(thickness));
      for (let j = 0; j < count; j++, cell++) {
        const x = (cell % SIDE) * (CELL + GAP);
        const y = Math.floor(cell / SIDE) * (CELL + GAP);
        ugCell.apply(new UTranslate(x, y)).draw(URectangle.build(CELL, CELL));
      }
    }
  }
}
