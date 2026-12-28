/**
 * Outlines for the xdot backend (ADR-004, #419): the sub-paths of a `UPath` or of a glyph, each one a chain of
 * cubic curves. Upstream PlantUML has no xdot output; the commands are those `SvgGraphics#svgPath` writes.
 */
import { arcTo, lineTo, quadTo, type CubicChain, type EndpointArc } from './xdot-geometry.js';

/** One sub-path. */
export interface Outline {
  /** The start point, then three points for each curve. */
  readonly chain: CubicChain;
  /** True while every segment is a straight line, so that the outline can be written as corners. */
  straight: boolean;
}

/** The corners of a straight outline: its start, then the end of each line. */
export function cornersOf(outline: Outline): number[] {
  const corners: number[] = [];
  for (let index = 0; index < outline.chain.length; index += 6) {
    corners.push(outline.chain[index]!, outline.chain[index + 1]!);
  }
  return corners;
}

/** Collects outlines from path commands. A command before the first move draws nothing, as in SVG. */
export class OutlineBuilder {
  readonly outlines: Outline[] = [];

  private get current(): Outline | undefined {
    return this.outlines[this.outlines.length - 1];
  }

  moveTo(x: number, y: number): void {
    this.outlines.push({ chain: [x, y], straight: true });
  }

  lineTo(x: number, y: number): void {
    if (this.current !== undefined) lineTo(this.current.chain, x, y);
  }

  quadTo(qx: number, qy: number, x: number, y: number): void {
    this.curve((chain) => quadTo(chain, qx, qy, x, y));
  }

  cubicTo(points: readonly number[]): void {
    this.curve((chain) => chain.push(...points));
  }

  arcTo(arc: EndpointArc): void {
    this.curve((chain) => arcTo(chain, arc));
  }

  /** Back to the start of the sub-path, as the `Z` of a glyph outline. */
  close(): void {
    const outline = this.current;
    if (outline === undefined) return;
    const [x, y] = [outline.chain[0]!, outline.chain[1]!];
    const end = outline.chain.length - 2;
    if (outline.chain[end] !== x || outline.chain[end + 1] !== y) lineTo(outline.chain, x, y);
  }

  private curve(add: (chain: CubicChain) => void): void {
    const outline = this.current;
    if (outline === undefined) return;
    add(outline.chain);
    outline.straight = false;
  }
}
