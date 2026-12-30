/**
 * T7b — the shared `<path>` `d`-string builder (`src/core/svg-path-builder.ts`).
 *
 * The defect this module exists to prevent: before T7b, three class-engine
 * renderers each hand-interpolated raw numbers into `M`/`L`/`A`/`C`
 * segments. That bypassed `svg.ts#attrs`'s formatting entirely, so once the
 * class engine's compensating `javaRound4` calls were removed (T6a-T6e) they
 * emitted raw floats -- `d="M8.5,6 L28.925000000000004,6 ..."`.
 *
 * Upstream has no such duplication: every coordinate reaches SVG through
 * `SvgGraphics#svgPath`, which formats each `UPath` segment via its own
 * `format()`. This module is that seam for the plain-string renderers.
 */
import { describe, it, expect } from 'vitest';

import { cubicTo } from '../../../src/core/svg-path-builder.js';

describe('svg-path-builder', () => {
  describe('formats every coordinate, so no raw float reaches a d attribute', () => {
    it('cubicTo formats all three control points', () => {
      expect(cubicTo({ x: 1.00005, y: 2 }, { x: 3, y: 4.9999 }, { x: 5.5, y: 6 })).toBe('C1,2 3,5 5.5,6');
    });
  });
});
