/**
 * ssd T2 section 2: for every state snapshot input, compare each leaf's core image (`calculateDimension`,
 * `getShapeType`) with the node state's own DOT builder writes for it. One line per leaf type: inputs seen, equal,
 * unequal (first example), core-throws (first message).
 * Usage: npx tsx plans/state-svek-driver/measurements/leaf-seam.mts <base-dir>
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { setLayoutInputObserver, type DotInputNode } from '../../../src/core/graph-layout.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { withJarCompatibleStyleInput } from '../../../src/core/internal-render-options.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { EntityImageState } from '../../../src/core/svek/image/EntityImageState.js';
import { EntityImagePseudoState } from '../../../src/core/svek/image/EntityImagePseudoState.js';
import { EntityImageDeepHistory } from '../../../src/core/svek/image/EntityImageDeepHistory.js';
import { EntityImageCircleStart } from '../../../src/core/svek/image/EntityImageCircleStart.js';
import { EntityImageCircleEnd } from '../../../src/core/svek/image/EntityImageCircleEnd.js';
import { EntityImageBranch } from '../../../src/core/svek/image/EntityImageBranch.js';
import { EntityImageSynchroBar } from '../../../src/core/svek/image/EntityImageSynchroBar.js';
import { EntityImageNote } from '../../../src/core/svek/image/EntityImageNote.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';

const SHAPE: Record<string, string> = {
  [ShapeType.RECTANGLE]: 'rect',
  [ShapeType.ROUND_RECTANGLE]: 'rounded',
  [ShapeType.CIRCLE]: 'circle',
  [ShapeType.DIAMOND]: 'diamond',
  [ShapeType.OVAL]: 'ellipse',
};

function coreImage(e: any, sp: any): any {
  const t = e.getLeafType();
  if (t === LeafType.STATE) return new EntityImageState(e, sp);
  if (t === LeafType.PSEUDO_STATE) return new EntityImagePseudoState(e, sp);
  if (t === LeafType.DEEP_HISTORY) return new EntityImageDeepHistory(e, sp);
  if (t === LeafType.CIRCLE_START || t === LeafType.JUNCTION) return new EntityImageCircleStart(e, sp);
  if (t === LeafType.CIRCLE_END) return new EntityImageCircleEnd(e, sp);
  if (t === LeafType.STATE_CHOICE) return new EntityImageBranch(e, sp);
  if (t === LeafType.STATE_FORK_JOIN) return new EntityImageSynchroBar(e, sp);
  if (t === LeafType.NOTE) return new EntityImageNote(e, sp);
  throw new Error(`no core image for ${String(t)}`);
}

interface Row {
  seen: number;
  equal: number;
  unequal: number;
  throws: number;
  ex?: string;
  thr?: string;
}
const rows = new Map<string, Row>();
const index = JSON.parse(readFileSync(join(process.argv[2]!, 'index.json'), 'utf8')) as Array<{
  engine: string;
  path: string;
}>;
const orig = statePlugin.layoutSync!;
for (const input of index.filter((r) => r.engine === 'state')) {
  let ast: any;
  let measurer: any;
  (statePlugin as any).layoutSync = (a: any, theme: any, m: any) => {
    ast = a;
    measurer = m;
    return orig(a, theme, m);
  };
  const nodes = new Map<string, DotInputNode>();
  setLayoutInputObserver(({ graph }) => {
    for (const n of graph.nodes) nodes.set(n.id, n);
  });
  try {
    renderSync(
      readFileSync(input.path, 'utf8'),
      withJarCompatibleStyleInput({
        measurer: new DeterministicMeasurer(),
        includeStore: fixtureIncludeStore(),
        filename: 'in.puml',
      }),
    );
  } catch {
    // an error page
  }
  setLayoutInputObserver(undefined);
  if (ast?.diagram === undefined) continue;
  const sb = new MeasurerStringBounder(measurer);
  const sp = ast.diagram.getSkinParam();
  const walk = (states: any[]): void => {
    for (const s of states) {
      walk(s.children ?? []);
      for (const r of s.concurrentRegions ?? []) walk(r);
      const e = s.entity;
      const node = nodes.get(s.id);
      if (e === undefined || node === undefined || e.isGroup()) continue;
      const key = `${String(e.getLeafType())}${s.stereotype ? ` <<${s.stereotype}>>` : ''}${e.getEntityPosition?.() && String(e.getEntityPosition()) !== 'NORMAL' ? ` pos=${String(e.getEntityPosition())}` : ''}`;
      const row = rows.get(key) ?? { seen: 0, equal: 0, unequal: 0, throws: 0 };
      rows.set(key, row);
      row.seen++;
      try {
        const img = coreImage(e, sp);
        const d = img.calculateDimension(sb);
        const shape = SHAPE[img.getShapeType()] ?? String(img.getShapeType());
        const ok =
          Math.abs(d.getWidth() - node.width) < 1e-9 &&
          Math.abs(d.getHeight() - node.height) < 1e-9 &&
          shape === (node.shape ?? 'rect');
        if (ok) row.equal++;
        else {
          row.unequal++;
          row.ex ??= `${input.path} ${s.id}: core ${d.getWidth()}x${d.getHeight()} ${shape} vs state ${node.width}x${node.height} ${node.shape}`;
        }
      } catch (err) {
        row.throws++;
        row.thr ??= `${input.path}: ${String(err).slice(0, 160)}`;
      }
    }
  };
  walk(ast.states);
  walk((ast.notes ?? []).map((n: any) => ({ ...n, children: [], concurrentRegions: [] })));
}
(statePlugin as any).layoutSync = orig;
for (const [k, r] of [...rows].sort()) {
  console.log(`${k}: seen ${r.seen} equal ${r.equal} unequal ${r.unequal} throws ${r.throws}`);
  if (r.ex) console.log(`  ex: ${r.ex}`);
  if (r.thr) console.log(`  throw: ${r.thr}`);
}
