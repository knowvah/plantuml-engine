/**
 * `Cluster#manageEntryExitPoint` is shared, order-dependent state (`Cluster.java:412-438`): a line refits the LAST
 * printed group it touches (`SvekEdge.java:1283-1285`, `ClusterDotString.java:100-103`), lines refit in link order
 * (`SvekEdge.java:686-689`), and a parent reads its child's rectangle as the child last left it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClusterLayout, type ClusterRectangleArea } from '../../../../src/core/svek/cluster-layout.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import { coreDotOf } from '../../../helpers/description-core-dot.js';
import { rootPassOf } from '../../../helpers/svek-root-pass.js';

/** `P` holds the port `pp` and `Q`, which holds the port `qp`; `O` is outside both. */
const NESTED = ['rectangle P {', 'portin pp', 'rectangle Q {', 'portin qp', 'component X', '}', '}', 'component O'];

/** The group name of each cluster a spy was called on. */
function groupNamesOf(contexts: readonly unknown[]): string[] {
  return contexts.map((cluster) => (cluster as ClusterLayout).getGroup().getName());
}

/** The refits made while the diagram is laid out, by group name, in order. */
function refitsOf(lines: string[]): string[] {
  vi.restoreAllMocks();
  const refit = vi.spyOn(ClusterLayout.prototype, 'manageEntryExitPoint');
  coreDotOf(lines);
  return groupNamesOf(refit.mock.contexts);
}

/** What `P`'s refit read as `Q`'s rectangle, and `Q`'s box as graphviz placed it and as the pass left it. */
function childReadBy(lines: string[]) {
  vi.restoreAllMocks();
  const refit = vi.spyOn(ClusterLayout.prototype, 'manageEntryExitPoint');
  const area = vi.spyOn(ClusterLayout.prototype, 'getRectangleArea');
  const { block } = coreDotOf(lines);
  if (!(block instanceof SvekResult)) throw new Error('a degenerated diagram has no svek pass');
  const parentRefit = groupNamesOf(refit.mock.contexts).indexOf('P');
  const after = refit.mock.invocationCallOrder[parentRefit]!;
  const areaOwners = groupNamesOf(area.mock.contexts);
  const readCall = area.mock.invocationCallOrder.findIndex((order, call) => areaOwners[call] === 'Q' && order > after);
  const read = area.mock.results[readCall]!.value as ClusterRectangleArea;
  const pass = rootPassOf(block);
  const index = pass.clusters.findIndex((c) => c.getGroup().getName() === 'Q');
  const placed = block
    .getDotStringFactory()
    .getLayoutResult()!
    .clusters!.find((c) => c.id === `cluster${index + 1}`)!;
  return { read, placed, left: pass.clusters[index]! };
}

afterEach(() => vi.restoreAllMocks());

describe('the refit of a group a line touches', () => {
  it('follows link order: the lines refit their groups in the order of the links', () => {
    expect(refitsOf([...NESTED, 'O --> Q', 'O --> P'])).toEqual(['Q', 'P']);
    expect(refitsOf([...NESTED, 'O --> P', 'O --> Q'])).toEqual(['P', 'Q']);
  });

  it('is the last printed group of the two a line touches', () => {
    const sibling = [
      'rectangle A {',
      'portin ap',
      'component X',
      '}',
      'rectangle B {',
      'portin bp',
      'component Y',
      '}',
    ];
    expect(refitsOf([...sibling, 'A --> B'])).toEqual(['B']);
    expect(refitsOf([...sibling.slice(4), ...sibling.slice(0, 4), 'A --> B'])).toEqual(['A']);
  });
});

describe('a parent reading its child port group', () => {
  it('reads the child as its own line left it when that line came first', () => {
    const { read, placed, left } = childReadBy([...NESTED, 'O --> Q', 'O --> P']);
    expect(read).toEqual(left.getRectangleArea());
    expect(read).not.toEqual({ x: placed.x, y: placed.y, width: placed.width, height: placed.height });
  });

  it('reads the child as graphviz placed it when the parent line came first', () => {
    const { read, placed, left } = childReadBy([...NESTED, 'O --> P', 'O --> Q']);
    expect(read).toEqual({ x: placed.x, y: placed.y, width: placed.width, height: placed.height });
    expect(read).not.toEqual(left.getRectangleArea());
  });
});
