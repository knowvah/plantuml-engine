/**
 * ssq T1 step 5: for every snapshot input (svg-snapshot.mts's inputs), the builder the state parse leaves on its skin
 * param and `currentStyleBuilderOf(pre)` (dark-tagged under `skinparam mode dark`) answer the same `Value#toString`
 * for every property × query the state images read. Prints one `DIFF` line per input that differs, then a count.
 *
 * Usage: npx tsx plans/state-style-queries/measurements/builder-equivalence.mts
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../../src/index.js';
import { buildBlockUmls, isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { currentStyleBuilderOf, isDark } from '../../../src/core/document-back-color.js';
import { registry } from '../../../src/core/dispatcher.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import type { PName } from '../../../src/core/style/PName.js';
import { setDarkScheme, type StyleBuilder } from '../../../src/core/style/StyleBuilder.js';
import { StyleQueries } from '../../../src/core/style/StyleQueries.js';
import type { StyleQuery } from '../../../src/core/style/StyleQuery.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const CACHE_DIR = join(REPO, 'test-results', 'dot-cache', 'state');
const FIXTURES_DIR = join(REPO, 'tests', 'fixtures');

const PROPERTIES: readonly PName[] = ['BackGroundColor', 'LineColor', 'FontColor', 'FontSize', 'LineThickness', 'RoundCorner'];
const QUERIES: ReadonlyArray<readonly [string, StyleQuery]> = [
  ['STATEDIAG_STATE', StyleQueries.STATEDIAG_STATE],
  ['STATEDIAG_STATE_NAME', StyleQueries.STATEDIAG_STATE_NAME],
  ['STATEDIAG_STATE_GROUP', StyleQueries.STATEDIAG_STATE_GROUP],
  ['ARROW+stateDiagram', StyleQueries.ARROW.add('stateDiagram')],
  ['DIAMOND+stateDiagram<<history>>', StyleQueries.DIAMOND.add('stateDiagram').withStereotype('history')],
];

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.puml')) out.push(full);
  }
}

function answers(builder: StyleBuilder): string[] {
  return QUERIES.flatMap(([name, query]) =>
    PROPERTIES.map((p) => `${name}.${p}=${builder.getMergedStyle(query)?.value(p).toString() ?? '-'}`),
  );
}

const files = readdirSync(CACHE_DIR)
  .sort()
  .map((row) => join(CACHE_DIR, row, 'in.puml'))
  .filter(existsSync);
walk(FIXTURES_DIR, files);

let compared = 0;
let differ = 0;
for (const path of files) {
  let blocks;
  try {
    blocks = buildBlockUmls(readFileSync(path, 'utf8'), { includeStore: fixtureIncludeStore(), filename: 'in.puml' } as Parameters<typeof buildBlockUmls>[1]);
  } catch {
    continue;
  }
  const first = blocks[0];
  if (first === undefined || !first.ok) continue;
  const source = {
    ...first.source,
    stylePositions: first.preprocessed.stylePositions,
    skinparamAssignments: first.preprocessed.skinparamAssignments,
    styleSource: first.preprocessed,
  };
  let resolution;
  try {
    resolution = registry.resolve(source, parseOptionsOf({}), commandCutsOf(first.preprocessed, first.source), isBlockEmpty(first));
  } catch {
    continue;
  }
  if (resolution.plugin.type !== 'state' || resolution.refusal !== undefined) continue;
  const ast = resolution.ast as StateDiagramAST;
  const entity = ast.states.find((s) => s.entity !== undefined)?.entity;
  if (entity === undefined) continue;
  const ours = answers(entity.getSkinParam().getCurrentStyleBuilder() as StyleBuilder);
  let reference = currentStyleBuilderOf(first.preprocessed);
  if (isDark(first.preprocessed)) {
    reference = reference.cloneMe();
    setDarkScheme(reference, true);
  }
  const theirs = answers(reference);
  compared++;
  const at = ours.findIndex((v, i) => v !== theirs[i]);
  if (at < 0) continue;
  differ++;
  console.log(`DIFF ${path.slice(REPO.length + 1)} ours ${ours[at]} reference ${theirs[at]}`);
}
console.log(`compared ${compared} differ ${differ}`);
