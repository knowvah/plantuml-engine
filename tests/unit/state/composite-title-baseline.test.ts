/**
 * Feature: a BORDER-POINT composite's title sits one pixel lower than a plain
 * composite's, because the two get their title position from different places.
 *
 * A plain composite takes it from graphviz's own cluster label, which
 * `DotStringFactory` hands to `Cluster#setTitlePosition` — jar-verified at
 * `y + 4 + textAscent` (`decede-10-buvu414`'s `E`, `bajelo-54-dixe684`'s
 * `Track_FSM.Run`, plus a 98-sample corpus probe).
 *
 * A composite whose title moved onto its `${id}ee` subgraph never gets one:
 * `Cluster#manageEntryExitPoint` computes it as `rectangleArea.getMinY() +
 * IEntityImage.MARGIN` (`Cluster.java:435`, `IEntityImage.java:45` — 5), and
 * `drawUState` draws the title block's top there (`:496-498`). Hence 15.8889
 * against 14.8889 for the same font.
 *
 * Both positions are core's since #302 (`ClusterLayout#setTitlePosition`, `#manageEntryExitPoint`, drawn by
 * `cluster-draw-state.ts#drawUState`); the values below are the jar's for these two sources, rendered with
 * `scripts/oracle-render.sh`.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

/** `state C { … }` with a link crossing its boundary, so `C` is a cluster of the root pass and not its own image. */
const PLAIN = '@startuml\nstate C {\n  state m\n  state n\n  m --> n\n}\nX --> m\n@enduml';
/** {@link PLAIN} with one member an entry point, which moves the title onto the `ee` subgraph. */
const WITH_PIN = '@startuml\nstate C {\n  state pin <<entryPoint>>\n  state m\n  m --> pin\n}\nX --> m\n@enduml';

/** The title's baseline below the top of the cluster's outline. */
function titleOffset(source: string): number {
  const svg = renderSync(source, { measurer: new DeterministicMeasurer() });
  const cluster = /<g class="cluster" data-qualified-name="C"[^>]*>(.*?)<\/g>/s.exec(svg)![1]!;
  const boxY = Number(/<rect x="[\d.]+" y="([\d.]+)"[^>]* rx="12.5"/.exec(cluster)![1]);
  const textY = Number(/<text x="[\d.]+" y="([\d.]+)"[^>]*>C<\/text>/.exec(cluster)![1]);
  return textY - boxY;
}

describe('composite title baseline — the border-point family sits 1px lower', () => {
  it('gives a border-point composite `IEntityImage.MARGIN` plus the ascent', () => {
    expect(titleOffset(WITH_PIN)).toBeCloseTo(15.889, 3);
  });

  it('leaves a plain composite on the title table graphviz placed: 4 plus the ascent', () => {
    expect(titleOffset(PLAIN)).toBeCloseTo(14.889, 3);
  });
});
