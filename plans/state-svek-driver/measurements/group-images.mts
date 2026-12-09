/**
 * ssd T4: for every composite in the state snapshot inputs, compare core `InnerStateAutonom` (child image a fixed
 * size) with `state-composite-sizing.ts#measureAutonomWrapper` (dimension and child offset), and core
 * `ConcurrentStates` with `stackConcurrentRegions` (regions a fixed size each). One line per outcome.
 * Usage: npx tsx plans/state-svek-driver/measurements/group-images.mts <base-dir>
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { XDimension2D } from '../../../src/core/klimt/geom/XDimension2D.js';
import { Margins } from '../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import { InnerStateAutonom } from '../../../src/core/svek/InnerStateAutonom.js';
import { ConcurrentStates } from '../../../src/core/svek/ConcurrentStates.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { measureAutonomWrapper, stackConcurrentRegions } from '../../../src/diagrams/state/state-composite-sizing.js';
import { clusterFonts, clusterStyleOf } from '../../../src/diagrams/state/state-cluster-style.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';

const CHILD = { width: 123.5, height: 77.25 };
const fake = (d: { width: number; height: number }) => ({
  calculateDimension: () => new XDimension2D(d.width, d.height),
  drawU: () => undefined,
  getShapeType: () => ShapeType.RECTANGLE,
  getShield: () => Margins.NONE,
  getOverscanX: () => 0,
  isHidden: () => false,
});
const tally = new Map<string, { n: number; ex?: string }>();
const note = (k: string, ex?: string) => {
  const t = tally.get(k) ?? { n: 0 };
  t.n++;
  t.ex ??= ex;
  tally.set(k, t);
};
const index = JSON.parse(readFileSync(join(process.argv[2]!, 'index.json'), 'utf8')) as Array<{ engine: string; path: string }>;
const orig = statePlugin.layoutSync!;
for (const input of index.filter((r) => r.engine === 'state')) {
  let cap: any;
  (statePlugin as any).layoutSync = (a: any, theme: any, m: any) => {
    cap = { ast: a, theme, m };
    return orig(a, theme, m);
  };
  try {
    renderSync(readFileSync(input.path, 'utf8'), withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), includeStore: fixtureIncludeStore(), filename: 'in.puml' }));
  } catch {
    // error page
  }
  if (cap?.ast?.diagram === undefined) continue;
  const sb = new MeasurerStringBounder(cap.m);
  const sp = cap.ast.diagram.getSkinParam();
  const walk = (states: any[]): void => {
    for (const s of states) {
      walk(s.children);
      for (const r of s.concurrentRegions) walk(r);
      if (s.children.length === 0 && s.concurrentRegions.length === 0) continue;
      if (s.entity === undefined) continue;
      try {
        const want = measureAutonomWrapper(s, CHILD, cap.theme, cap.m, clusterFonts(clusterStyleOf(s, cap.theme, true), cap.theme));
        const img = new InnerStateAutonom(fake(CHILD), s.entity, sp);
        const got = img.calculateDimension(sb);
        const ok = Math.abs(got.getWidth() - want.width) < 1e-9 && Math.abs(got.getHeight() - want.height) < 1e-9 && Math.abs(img.getSpaceYforURL(sb) - want.childOffset.y) < 1e-9;
        note(ok ? 'autonom equal' : 'autonom unequal', ok ? undefined : `${input.path} ${s.id}: core ${got.getWidth()}x${got.getHeight()} y${img.getSpaceYforURL(sb)} vs ${want.width}x${want.height} y${want.childOffset.y}`);
      } catch (e) {
        note('autonom throws', `${input.path} ${s.id}: ${String(e).slice(0, 200)}`);
      }
      if (s.concurrentRegions.length > 0) {
        const dims = s.concurrentRegions.map((_: unknown, i: number) => ({ width: 40 + 7 * i, height: 30 + 11 * i }));
        const want = stackConcurrentRegions(dims, s.concurrentSeparator ?? 'HORIZONTAL');
        const sepChar = (s.concurrentSeparator ?? 'HORIZONTAL') === 'VERTICAL' ? '|' : '-';
        const got = new ConcurrentStates(dims.map(fake), sepChar, sp, s.entity.getStereotype()).calculateDimension(sb);
        const ok = got.getWidth() === want.width && got.getHeight() === want.height;
        note(ok ? 'concurrent equal' : 'concurrent unequal', ok ? undefined : `${input.path} ${s.id}`);
      }
    }
  };
  walk(cap.ast.states);
}
(statePlugin as any).layoutSync = orig;
for (const [k, t] of [...tally].sort()) console.log(`${k}: ${t.n}${t.ex ? `\n  ex: ${t.ex}` : ''}`);
