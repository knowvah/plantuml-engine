/**
 * A ClusterHeader-family composite's title Y comes from graphviz's placed
 * title table (`clusters[].label`), not a fixed constant.
 *
 * `DotStringFactory#solve` (`DotStringFactory.java:436-439`) calls
 * `cluster.setTitlePosition(SvekUtils.getMinXY(pointsTitle))` -- the min
 * corner of the title table polygon (`Cluster.java:274-276`). `drawUState`
 * (`Cluster.java:496-498`) then draws the title block with its TOP at
 * `xyTitle.getY()` (`HorizontalAlignment.draw` adds ypadding 0,
 * `HorizontalAlignment.java:85-88`), so the baseline is that min Y plus the
 * first line's ascent. Core holds the position (`ClusterLayout#setTitlePosition`) and draws at it (#302).
 *
 * Oracle: `state/decede-10-buvu414` cluster `E`: box y 16.5, title table
 * centre y 25, height 9 -> min Y 20.5 -> margin 4; jar baseline 38.389.
 */
import { describe, it, expect } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';

describe('composite title baseline', () => {
  it('equals the jar for decede-10-buvu414 cluster E', () => {
    const src = `@startuml
<style>
stateDiagram {
  RoundCorner 2
  Shadowing 0
  BackgroundColor cyan
  LineColor green
  FontColor red
}
</style>
state A {
  state B {
  }
  state C {
    state c : state c
  }
}

state E {
  state F
}

state S1 : state S1
state S2

F --> S1

@enduml`;
    const svg = renderSync(src, { measurer: new DeterministicMeasurer() });
    expect(/<text x="[\d.]+" y="([\d.]+)"[^>]*>E<\/text>/.exec(svg)?.[1]).toBe('38.389');
  });
});
