/**
 * lgm-T1b (A3): description `lhead`/`ltail` clip against the rectangle `Cluster#manageEntryExitPoint` left
 * (`svek/Cluster.java:412-438`, `SvekEdge.java:686-698`, `ClusterDotString.java:100-103`), with lines in `allLines()`
 * order. The box arithmetic is core's (`tests/unit/core/svek/cluster-layout-frontier.test.ts`); this is the jar's own
 * drawing of a port cluster several lines end on, each clipped against the box the lines before it left.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { mismatchedLinks } from '../../helpers/link-endpoints.js';

describe('description port cluster against the jar', () => {
  const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/lgm-T1b/desc-port-cluster-lines');

  it('renders every link end equal to the jar’s', () => {
    const ours = renderSync(readFileSync(`${FIXTURE}.puml`, 'utf8'), { measurer: new DeterministicMeasurer() });
    expect(mismatchedLinks(ours, readFileSync(`${FIXTURE}.svg`, 'utf8'))).toEqual([]);
  });
});
