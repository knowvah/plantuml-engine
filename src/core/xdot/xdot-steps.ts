/**
 * Drawing steps as xdot text: the value of one `_draw_` attribute (ADR-004, #418).
 *
 * xdot keeps a pen: line style, pen color, fill, font and text flags hold until changed. Each attribute
 * states all of them before its first use, so a value can be read alone, and after that only what changes.
 * graphviz writes the same steps in the same order: style, pen color, fill, then the shape
 * (`~/git/graphviz/plugin/core/gvrender_core_dot.c:161-203`, `:596-651`); font, pen color, flags, then the
 * text (`:490-529`).
 *
 * Upstream PlantUML has no such output; the format is graphviz's.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 */
import { finite, flippedPoints, flippedY, utf8Length, xdotCounted, xdotNumber } from './xdot-text.js';
import type {
  XdotImageStep,
  XdotLinearGradient,
  XdotPaint,
  XdotPen,
  XdotStep,
  XdotTextAlign,
  XdotTextStep,
} from './xdot-types.js';

/** The `j` of a `T` step. @see ~/git/graphviz/plugin/core/gvrender_core_dot.c:500-511 */
const ALIGNMENT: Readonly<Record<XdotTextAlign, number>> = { left: -1, center: 0, right: 1 };

/** The filled and the outlined letter of a shape. For a curve they are the reverse of the others (`:626-629`). */
const LETTERS = {
  ellipse: { filled: 'E', outline: 'e' },
  polygon: { filled: 'P', outline: 'p' },
  bezier: { filled: 'b', outline: 'B' },
} as const;

/** What the pen holds, as written text. Undefined until first stated. */
interface PenState {
  width?: string;
  style?: string;
  color?: string;
  fill?: string;
  font?: string;
  flags?: number;
}

/**
 * `[x0 y0 x1 y1 n at color ...]`. The stops are counted strings inside the counted string, written raw:
 * the outer one doubles the backslashes. @see ~/git/graphviz/plugin/core/gvrender_core_dot.c:531-594
 */
function gradientText(gradient: XdotLinearGradient, pageHeight: number): string {
  const ends = [
    xdotNumber(gradient.x0),
    flippedY(gradient.y0, pageHeight),
    xdotNumber(gradient.x1),
    flippedY(gradient.y1, pageHeight),
  ];
  const stops = gradient.stops.map((stop) => `${xdotNumber(stop.at)} ${utf8Length(stop.color)} -${stop.color}`);
  return `[${[...ends, gradient.stops.length, ...stops].join(' ')}]`;
}

class StepWriter {
  private readonly out: string[] = [];
  private readonly state: PenState = {};

  constructor(private readonly pageHeight: number) {}

  /** Writes `letter` and `text` if the pen does not hold `text` under `key` already. */
  private set(key: Exclude<keyof PenState, 'flags'>, letter: string, text: string): void {
    if (this.state[key] === text) return;
    this.state[key] = text;
    this.out.push(`${letter} ${xdotCounted(text)}`);
  }

  private pen(pen: XdotPen): void {
    this.set('width', 'S', `setlinewidth(${xdotNumber(pen.width)})`);
    this.set('style', 'S', pen.style);
    this.set('color', 'c', pen.color);
  }

  private fill(paint: XdotPaint): void {
    this.set('fill', 'C', typeof paint === 'string' ? paint : gradientText(paint, this.pageHeight));
  }

  private points(points: readonly number[]): string {
    const pairs = flippedPoints(points, this.pageHeight);
    return [pairs.length, ...pairs.map(([x, y]) => `${x} ${y}`)].join(' ');
  }

  private text(step: XdotTextStep): void {
    const { font } = step;
    const fontText = `${xdotNumber(font.size)} ${xdotCounted(font.family)}`;
    if (this.state.font !== fontText) this.out.push(`F ${fontText}`);
    this.state.font = fontText;
    this.set('color', 'c', step.color);
    if (this.state.flags !== font.flags) this.out.push(`t ${finite(font.flags)}`);
    this.state.flags = font.flags;
    const at = `${xdotNumber(step.x)} ${flippedY(step.y, this.pageHeight)}`;
    this.out.push(`T ${at} ${ALIGNMENT[step.align]} ${xdotNumber(step.width)} ${xdotCounted(step.text)}`);
  }

  /** graphviz names an image's box by its lower left corner (`~/git/graphviz/plugin/core/gvrender_core_dot.c:653-663`). */
  private image(step: XdotImageStep): void {
    const corner = `${xdotNumber(step.x)} ${flippedY(finite(step.y) + finite(step.height), this.pageHeight)}`;
    this.out.push(`I ${corner} ${xdotNumber(step.width)} ${xdotNumber(step.height)} ${xdotCounted(step.name)}`);
  }

  write(step: XdotStep): void {
    if (step.op === 'text') return this.text(step);
    if (step.op === 'image') return this.image(step);
    this.pen(step.pen);
    if (step.op === 'polyline') {
      this.out.push(`L ${this.points(step.points)}`);
      return;
    }
    if (step.fill !== undefined) this.fill(step.fill);
    const letter = LETTERS[step.op][step.fill === undefined ? 'outline' : 'filled'];
    if (step.op === 'ellipse') {
      const centre = `${xdotNumber(step.cx)} ${flippedY(step.cy, this.pageHeight)}`;
      this.out.push(`${letter} ${centre} ${xdotNumber(step.rx)} ${xdotNumber(step.ry)}`);
      return;
    }
    this.out.push(`${letter} ${this.points(step.points)}`);
  }

  /** Every step ends in a space, as graphviz's do; no steps is the empty text. */
  toString(): string {
    return this.out.map((step) => `${step} `).join('');
  }
}

/**
 * The value of a drawing attribute, not yet quoted for DOT.
 * @param pageHeight the height y is flipped on
 * @throws {XdotValueError} if a number is not finite
 */
export function writeSteps(steps: readonly XdotStep[], pageHeight: number): string {
  const writer = new StepWriter(pageHeight);
  for (const step of steps) writer.write(step);
  return writer.toString();
}
