/** One solved pass drawn twice: the qualifier boxes and the constraint's ends start each draw where the walk left them. */
import { describe, expect, it } from 'vitest';
import { keepDrawState } from '../../../../src/core/svek/svek-draw-state.js';
import { classCoreDotOf } from '../../../helpers/class-core-dot.js';

/** Wider than the room graphviz leaves between two line ends of one class. */
const WIDE = 'a qualifier key of many characters';
const KALS = ['class A', `A [${WIDE}] --> B`, `A [${WIDE}] --> C`, `A [${WIDE}] --> D`];
const CONSTRAINT = ['class A', 'class B', 'class C', 'A --> B', 'A --> C', 'constraint on links : {xor}'];

describe('keepDrawState', () => {
  it.each([
    ['overlapping qualifier boxes', KALS],
    ['a constraint on two links', CONSTRAINT],
  ])('gives %s back their place', (_title, lines) => {
    const { drawFirstPass, result } = classCoreDotOf(...lines);
    const restore = keepDrawState(result.getDotStringFactory().getBibliotekon());
    const first = drawFirstPass();
    const moved = drawFirstPass();
    restore();
    expect(drawFirstPass()).toEqual(first);
    // Without it the second draw differs, so the state is what the two share.
    expect(moved).not.toEqual(first);
  });
});
