/**
 * Valid only at T2 (`25fedd2e6`, tag `class-style-queries/pre-squash`), where decision-journal row 6 measured it: it reads
 * `Classifier.styleGeneration`, which T16 removed, so at any later commit its "old" builder is the diagram's last one and
 * its `DIFF` lines mean nothing.
 *
 * csq T2 (from `plans/description-style-queries/measurements/builder-equivalence.mts`): for every class input of the
 * snapshot, the builder the annotators read before T2 (`services.styleBuilder` / `styleBuilderAt`,
 * `layout-services.ts`) and the one the parse now leaves on the core objects (D2, `class-style-builders.ts`) answer the
 * same `Value#toString` for every property of the queries the six annotators issue:
 * - a classifier: its entity's builder (`Entity.java:760-773`) and the diagram's last;
 * - a namespace: the diagram's last builder;
 * - a link: `link.getStyleBuilder()` (`Link.java:93,130`).
 * Inputs whose thunk answered no builder (`skinparam mode dark`, a rejected `<style>`) are counted, not compared.
 *
 * Usage: npx tsx plans/class-style-queries/measurements/builder-equivalence.mts
 * Prints one `DIFF` line per differing element (its first difference), then the counts.
 */
// Code review: plans/ measurement scripts are neither format- nor lint-checked. Revisit if this script outlives the
// mission or moves to scripts/.
import { fileURLToPath } from 'node:url';
import { classPlugin } from '../../../src/diagrams/class/index.js';
import { layoutServicesSync } from '../../../src/core/elk/layout-services.js';
import { firstPageOf } from '../../../src/core/preprocessor-first-page.js';
import { Stereotype } from '../../../src/core/stereo/Stereotype.js';
import type { PName } from '../../../src/core/style/PName.js';
import type { SName } from '../../../src/core/style/SName.js';
import type { StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQuery } from '../../../src/core/style/StyleQuery.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { diagramBuilderOf, entityBuilderOf, linkBuilderOf } from '../../../src/diagrams/class/class-style-builders.js';
import { rawStereotypeLabels } from '../../../src/diagrams/class/class-stereotype.js';
import { currentShard, printCounts, routed, runShards, shardOf } from './render-inputs.mjs';

const PROPERTIES: readonly PName[] = [
  'LineColor',
  'BackGroundColor',
  'FontColor',
  'FontSize',
  'FontStyle',
  'FontName',
  'Shadowing',
  'RoundCorner',
  'LineThickness',
  'LineStyle',
  'HorizontalAlignment',
  'MinimumWidth',
  'MaximumWidth',
];

/** One query per annotator read: class box and header, stereotype, object kinds, state, a symbol's title, groups. */
const NODE_QUERIES: readonly (readonly SName[])[] = [
  ['root', 'element', 'classDiagram', 'class_'],
  ['root', 'element', 'classDiagram', 'class_', 'header'],
  ['root', 'element', 'classDiagram', 'class_', 'stereotype'],
  ['root', 'element', 'objectDiagram', 'object'],
  ['root', 'element', 'objectDiagram', 'map', 'header'],
  ['root', 'element', 'objectDiagram', 'json'],
  ['root', 'element', 'stateDiagram', 'state'],
  ['root', 'element', 'classDiagram', 'component', 'title'],
  ['root', 'element', 'classDiagram', 'group', 'package_'],
  ['root', 'element', 'classDiagram', 'package_', 'title'],
];
const LINK_QUERIES: readonly (readonly SName[])[] = [
  ['root', 'element', 'classDiagram', 'arrow'],
  ['root', 'element', 'classDiagram', 'arrow', 'cardinality'],
];

function firstDifference(
  old: StyleBuilder,
  now: StyleBuilder,
  queries: readonly (readonly SName[])[],
  labels: readonly string[],
): string | undefined {
  const stereotype = labels.length === 0 ? undefined : Stereotype.build(labels.join(''));
  for (const snames of queries) {
    const query = StyleQuery.of3(...snames).withStereotype(stereotype);
    const [a, b] = [old.getMergedStyle(query), now.getMergedStyle(query)];
    for (const p of PROPERTIES) {
      const [x, y] = [a?.value(p).toString() ?? '-', b?.value(p).toString() ?? '-'];
      if (x !== y) return `${snames.join('.')}.${p} old ${x} new ${y}`;
    }
  }
  return undefined;
}

function comparePage(slug: string, page: ClassDiagramAST, services: Services, add: (name: string) => void): void {
  const check = (kind: string, id: string, old: StyleBuilder | undefined, now: StyleBuilder | undefined, labels: readonly string[]): void => {
    if (old === undefined || now === undefined) return add(`${kind} without a builder`);
    add(`${kind} compared`);
    const d = firstDifference(old, now, kind === 'links' ? LINK_QUERIES : NODE_QUERIES, labels);
    if (d === undefined) return;
    add(`${kind} differ`);
    console.log(`DIFF ${slug} ${kind} ${id} ${d}`);
  };
  const last = services.styleBuilder?.();
  for (const c of page.classifiers) {
    const labels = c.stereotype === undefined ? [] : rawStereotypeLabels(c.stereotype);
    check('entity-builders', c.id, services.styleBuilder?.(c.styleGeneration), entityBuilderOf(c), labels);
    check('diagram-builders', c.id, last, diagramBuilderOf(c), labels);
  }
  for (const ns of page.namespaces) {
    const labels = ns.stereotype === undefined ? [] : rawStereotypeLabels(ns.stereotype);
    check('group-builders', ns.id, last, diagramBuilderOf(ns), labels);
  }
  for (const rel of page.relationships) {
    const at = rel.sourceLine === undefined ? undefined : services.styleBuilderAt?.(rel.sourceLine);
    check('links', `${rel.from}->${rel.to}`, at ?? last, linkBuilderOf(rel), (rel.stereotypeTags ?? []).map((t) => `<<${t}>>`));
  }
}

type Services = ReturnType<typeof layoutServicesSync>;

function runShard(index: number, count: number): void {
  const counts = new Map<string, number>();
  const add = (name: string): void => void counts.set(name, (counts.get(name) ?? 0) + 1);
  for (const input of shardOf(index, count)) {
    const hit = routed(input.path);
    const ast = hit?.ast as ClassDiagramAST | undefined;
    if (hit === undefined || ast?.classifiers === undefined) continue;
    add('inputs');
    const services = layoutServicesSync(classPlugin as never, ast, { elk: {} } as never, firstPageOf(hit.first.preprocessed));
    if (services.styleBuilder === undefined) {
      add('inputs without a thunk');
      continue;
    }
    for (const [i, page] of (ast.pages ?? [ast]).entries()) comparePage(`${input.kind}/${input.slug}#${i}`, page, services, add);
  }
  printCounts(counts);
}

const shard = currentShard();
if (shard !== undefined) runShard(shard.index, shard.count);
else {
  const totals = await runShards(fileURLToPath(import.meta.url), []);
  for (const [name, n] of [...totals].sort()) console.log(`${name} ${n}`);
}
