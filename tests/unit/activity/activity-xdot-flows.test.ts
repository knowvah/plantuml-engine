/**
 * #455: the ways through the arrows of an activity layout (`activity-xdot-flows.ts#flowsOf`). An arrow that joins
 * another names no step at that end; the flow goes on along the arrow it joined.
 */
import { describe, expect, it } from 'vitest';
import { flowsOf, type FlowPiece } from '../../../src/diagrams/activity/activity-xdot-flows.js';

type Pair = readonly [number, number];

/** A piece through `points`, with the steps its ends are on. */
function piece(points: readonly Pair[], ends: { tail?: string; head?: string } = {}, gathers = false): FlowPiece {
  return { points: points.map(([x, y]) => ({ x, y })), gathers, ...ends };
}

/** A line that gathers arrows. */
const line = (points: readonly Pair[], ends: { tail?: string; head?: string } = {}): FlowPiece =>
  piece(points, ends, true);

/** Each flow as `tail -> head`, the pieces of its way and the points of its way. */
function read(pieces: readonly FlowPiece[]): [string, number[], Pair[]][] {
  return flowsOf(pieces).map((flow) => [
    `${flow.tail} -> ${flow.head}`,
    [...flow.pieces],
    flow.points.map(({ x, y }) => [x, y] as const),
  ]);
}

/** Each flow as `tail -> head` with the pieces of its way. */
const ways = (pieces: readonly FlowPiece[]): [string, number[]][] => read(pieces).map(([name, way]) => [name, way]);

describe('flowsOf: an arrow between two steps', () => {
  it('is one flow, along its points', () => {
    const arrow = piece(
      [
        [0, 0],
        [0, 20],
        [30, 20],
      ],
      { tail: 'a', head: 'b' },
    );
    expect(read([arrow])).toEqual([
      [
        'a -> b',
        [0],
        [
          [0, 0],
          [0, 20],
          [30, 20],
        ],
      ],
    ]);
  });

  it('is a flow of its own beside another between the same steps', () => {
    const left = piece(
      [
        [0, 0],
        [0, 40],
      ],
      { tail: 'if', head: 'merge' },
    );
    const right = piece(
      [
        [20, 0],
        [20, 40],
      ],
      { tail: 'if', head: 'merge' },
    );
    expect(ways([left, right])).toEqual([
      ['if -> merge', [0]],
      ['if -> merge', [1]],
    ]);
  });

  it('is none where an end is on no step and joins nothing', () => {
    expect(
      read([
        piece(
          [
            [0, 0],
            [0, 20],
          ],
          { tail: 'a' },
        ),
        piece(
          [
            [50, 0],
            [50, 20],
          ],
          { head: 'b' },
        ),
      ]),
    ).toEqual([]);
  });
});

describe('flowsOf: arrows that meet on a line', () => {
  // The ways out of an `elseif` chain end on one line without a tip, and one arrow leaves it
  // (`FtileIfLongHorizontal.java:476-511`, `ConnectionHline`: a connection between no tiles).
  const one = piece(
    [
      [0, 0],
      [0, 20],
    ],
    { tail: 'one' },
  );
  const two = piece(
    [
      [40, 0],
      [40, 20],
    ],
    { tail: 'two' },
  );
  const three = piece(
    [
      [80, 0],
      [80, 20],
    ],
    { tail: 'three' },
  );
  const hline = line([
    [0, 20],
    [80, 20],
  ]);
  const out = piece(
    [
      [30, 20],
      [30, 40],
    ],
    { head: 'stop' },
  );

  it('lead each from its step to the step the line leads to, either way along the line', () => {
    expect(read([one, two, three, hline, out])).toEqual([
      [
        'one -> stop',
        [0, 3, 4],
        [
          [0, 0],
          [0, 20],
          [30, 20],
          [30, 40],
        ],
      ],
      [
        'two -> stop',
        [1, 3, 4],
        [
          [40, 0],
          [40, 20],
          [30, 20],
          [30, 40],
        ],
      ],
      [
        'three -> stop',
        [2, 3, 4],
        [
          [80, 0],
          [80, 20],
          [30, 20],
          [30, 40],
        ],
      ],
    ]);
  });

  it('lead nowhere where no arrow leaves the line', () => {
    expect(read([one, two, three, hline])).toEqual([]);
  });

  it('pass a corner of the line on their way', () => {
    const bent = line([
      [0, 20],
      [0, 30],
      [80, 30],
    ]);
    const below = piece(
      [
        [80, 30],
        [80, 50],
      ],
      { head: 'stop' },
    );
    expect(read([one, bent, below])).toEqual([
      [
        'one -> stop',
        [0, 1, 2],
        [
          [0, 0],
          [0, 20],
          [0, 30],
          [80, 30],
          [80, 50],
        ],
      ],
    ]);
  });

  it('leave a line through its first end too', () => {
    // The line starts on an arrow that runs past it, and a step's arrow ends on its far end.
    const past = piece(
      [
        [0, 0],
        [0, 40],
      ],
      { tail: 'a', head: 'b' },
    );
    const link = line([
      [0, 20],
      [50, 20],
    ]);
    const from = piece(
      [
        [50, 0],
        [50, 20],
      ],
      { tail: 'c' },
    );
    expect(read([past, link, from])).toEqual([
      [
        'a -> b',
        [0],
        [
          [0, 0],
          [0, 40],
        ],
      ],
      [
        'c -> b',
        [2, 1, 0],
        [
          [50, 0],
          [50, 20],
          [0, 20],
          [0, 40],
        ],
      ],
    ]);
  });
});

describe('flowsOf: a gathering line whose way out was merged with a branch', () => {
  // Upstream merges two arrows where one ends at the start of the other (`Snake.java:303-328`), and never merges
  // the line (`withMerge(NONE)`, `FtileIfLongHorizontal.java:507`): the merged arrow runs through the line.
  const one = piece(
    [
      [0, 0],
      [0, 20],
    ],
    { tail: 'one' },
  );
  const merged = piece(
    [
      [40, 0],
      [40, 40],
    ],
    { tail: 'two', head: 'next' },
  );
  const three = piece(
    [
      [80, 0],
      [80, 20],
    ],
    { tail: 'three' },
  );
  const hline = line([
    [0, 20],
    [80, 20],
  ]);

  it('leads the other branches out along the arrow that runs through it', () => {
    expect(read([one, merged, three, hline])).toEqual([
      [
        'one -> next',
        [0, 3, 1],
        [
          [0, 0],
          [0, 20],
          [40, 20],
          [40, 40],
        ],
      ],
      [
        'two -> next',
        [1],
        [
          [40, 0],
          [40, 40],
        ],
      ],
      [
        'three -> next',
        [2, 3, 1],
        [
          [80, 0],
          [80, 20],
          [40, 20],
          [40, 40],
        ],
      ],
    ]);
  });

  it('does not where an arrow starts on the line: that one is the way out', () => {
    const out = piece(
      [
        [60, 20],
        [60, 40],
      ],
      { head: 'stop' },
    );
    expect(ways([one, merged, hline, out])).toEqual([
      ['one -> stop', [0, 2, 3]],
      ['two -> next', [1]],
    ]);
  });

  it('does not where two arrows run through it: neither is known to be the way out', () => {
    const other = piece(
      [
        [60, 0],
        [60, 40],
      ],
      { tail: 'x', head: 'y' },
    );
    expect(ways([one, merged, other, hline])).toEqual([
      ['two -> next', [1]],
      ['x -> y', [2]],
    ]);
  });

  it('does not join two arrows that only cross', () => {
    const across = piece(
      [
        [0, 20],
        [80, 20],
      ],
      { tail: 'a' },
    );
    expect(ways([merged, across])).toEqual([['two -> next', [0]]]);
  });
});

describe('flowsOf: an arrow that starts and ends on the same arrow', () => {
  // Two empty cases of a `switch`: the second leaves the first and comes back to it.
  const first = piece(
    [
      [0, 0],
      [60, 0],
      [60, 40],
      [0, 40],
    ],
    { tail: 'switch', head: 'merge' },
  );
  const second = piece([
    [30, 0],
    [30, 40],
  ]);

  it('is a way of its own', () => {
    expect(read([first, second])).toEqual([
      [
        'switch -> merge',
        [0],
        [
          [0, 0],
          [60, 0],
          [60, 40],
          [0, 40],
        ],
      ],
      [
        'switch -> merge',
        [0, 1, 0],
        [
          [0, 0],
          [30, 0],
          [30, 40],
          [0, 40],
        ],
      ],
    ]);
  });
});

describe('flowsOf: an arrow that starts or ends on another arrow', () => {
  it('goes on to the head of the arrow it ends on (`break`)', () => {
    const exit = piece(
      [
        [0, 0],
        [0, 60],
        [40, 60],
        [40, 80],
      ],
      { tail: 'while', head: 'after' },
    );
    const stub = piece(
      [
        [40, 20],
        [40, 30],
        [0, 30],
      ],
      { tail: 'inside' },
    );
    expect(read([exit, stub])).toEqual([
      [
        'while -> after',
        [0],
        [
          [0, 0],
          [0, 60],
          [40, 60],
          [40, 80],
        ],
      ],
      [
        'inside -> after',
        [1, 0],
        [
          [40, 20],
          [40, 30],
          [0, 30],
          [0, 60],
          [40, 60],
          [40, 80],
        ],
      ],
    ]);
  });

  it('comes from the tail of the arrow it starts on (`switch`)', () => {
    const first = piece(
      [
        [60, 0],
        [10, 0],
        [10, 20],
      ],
      { tail: 'switch', head: 'case 1' },
    );
    const second = piece(
      [
        [30, 0],
        [30, 20],
      ],
      { head: 'case 2' },
    );
    const third = piece(
      [
        [50, 0],
        [50, 20],
      ],
      { head: 'case 3' },
    );
    expect(read([first, second, third])).toEqual([
      [
        'switch -> case 1',
        [0],
        [
          [60, 0],
          [10, 0],
          [10, 20],
        ],
      ],
      [
        'switch -> case 2',
        [0, 1],
        [
          [60, 0],
          [30, 0],
          [30, 20],
        ],
      ],
      [
        'switch -> case 3',
        [0, 2],
        [
          [60, 0],
          [50, 0],
          [50, 20],
        ],
      ],
    ]);
  });

  it('goes on into the arrow that starts where it ends', () => {
    const first = line(
      [
        [0, 0],
        [0, 20],
        [30, 20],
      ],
      { tail: 'a' },
    );
    const second = piece(
      [
        [30, 20],
        [30, 50],
      ],
      { head: 'b' },
    );
    expect(read([first, second])).toEqual([
      [
        'a -> b',
        [0, 1],
        [
          [0, 0],
          [0, 20],
          [30, 20],
          [30, 50],
        ],
      ],
    ]);
  });

  it('does not run back along an arrow: what left it before the join is not reached', () => {
    const through = piece(
      [
        [0, 0],
        [100, 0],
      ],
      { tail: 's1', head: 't1' },
    );
    const early = piece(
      [
        [20, 0],
        [20, 30],
      ],
      { head: 't2' },
    );
    const late = piece(
      [
        [60, 30],
        [60, 0],
      ],
      { tail: 's2' },
    );
    expect(ways([through, early, late])).toEqual([
      ['s1 -> t1', [0]],
      ['s1 -> t2', [0, 1]],
      ['s2 -> t1', [2, 0]],
    ]);
  });

  it('does not enter an arrow through its tip', () => {
    // `into` ends on the line; a flow on the line does not go up it to where it came from.
    const into = piece(
      [
        [40, 0],
        [40, 20],
      ],
      { tail: 'a' },
    );
    const rail = line(
      [
        [0, 20],
        [80, 20],
      ],
      { tail: 'b' },
    );
    expect(read([into, rail])).toEqual([]);
  });

  it('takes a join that is off by the rounding of the layout', () => {
    const exit = piece(
      [
        [0, 0],
        [0, 60],
      ],
      { tail: 'while', head: 'after' },
    );
    const stub = piece(
      [
        [40, 30],
        [5e-7, 30],
      ],
      { tail: 'inside' },
    );
    expect(ways([exit, stub])).toEqual([
      ['while -> after', [0]],
      ['inside -> after', [1, 0]],
    ]);
  });

  it('does not join an arrow that only passes near', () => {
    const exit = piece(
      [
        [0, 0],
        [0, 60],
      ],
      { tail: 'while', head: 'after' },
    );
    const stub = piece(
      [
        [40, 30],
        [1, 30],
      ],
      { tail: 'inside' },
    );
    expect(ways([exit, stub])).toEqual([['while -> after', [0]]]);
  });
});

describe('flowsOf: order and loops', () => {
  it('ends where lines lead round to each other', () => {
    const a = line([
      [0, 0],
      [20, 0],
    ]);
    const b = line([
      [20, 0],
      [20, 20],
    ]);
    const c = line([
      [20, 20],
      [0, 0],
    ]);
    const from = piece(
      [
        [-20, 0],
        [0, 0],
      ],
      { tail: 's' },
    );
    const to = piece(
      [
        [20, 20],
        [40, 20],
      ],
      { head: 't' },
    );
    // The short way, and the one that passes the two lines the short way does not.
    expect(ways([a, b, c, from, to])).toEqual([
      ['s -> t', [3, 2, 4]],
      ['s -> t', [3, 0, 1, 4]],
    ]);
  });

  it('gives the flows by the piece they leave their step with, then by the piece they arrive with', () => {
    const second = piece(
      [
        [30, 0],
        [30, 20],
      ],
      { head: 'case 2' },
    );
    const first = piece(
      [
        [60, 0],
        [10, 0],
        [10, 20],
      ],
      { tail: 'switch', head: 'case 1' },
    );
    const other = piece(
      [
        [90, 0],
        [90, 20],
      ],
      { tail: 'x', head: 'y' },
    );
    expect(ways([second, first, other])).toEqual([
      ['switch -> case 2', [1, 0]],
      ['switch -> case 1', [1]],
      ['x -> y', [2]],
    ]);
  });

  it('leads a step back to itself', () => {
    const loop = piece(
      [
        [0, 0],
        [20, 0],
        [20, 20],
        [0, 20],
      ],
      { tail: 'a', head: 'a' },
    );
    expect(ways([loop])).toEqual([['a -> a', [0]]]);
  });
});
