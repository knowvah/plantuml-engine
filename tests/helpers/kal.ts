/** A qualifier box of an entity, standing in for `svek/Kal.ts` where a test files one itself. */
import type { Direction } from '../../src/core/abel/Direction.js';
import type { Kal } from '../../src/core/abel/Kal.js';
import { XDimension2D } from '../../src/core/klimt/geom/XDimension2D.js';

const HEIGHT = 16;

export function kalOn(position: Direction, x1 = 0, x2 = 0): Kal {
  return {
    getPosition: () => position,
    getDimension: () => new XDimension2D(x2 - x1, HEIGHT),
    getX1: () => x1,
    getX2: () => x2,
    moveX: () => undefined,
    drawU: () => undefined,
  };
}
