/**
 * dsq T4 step 3: for every description input of the snapshot, nodes whose entity `getUSymbol().getSNames()` differs
 * from `symbolSNames(node.symbol, theme)` (the pre-T4 query input). Prints one line per (old, new, symbol) pair with a
 * count and an example input.
 * Usage: npx tsx plans/description-style-queries/measurements/symbol-snames.mts
 */
import { isBlockEmpty } from '../../../src/core/BlockUmlBuilder.js';
import { buildTheme } from '../../../src/core/build-theme.js';
import { symbolSNames } from '../../../src/core/decoration/symbol/usymbol-resolve.js';
import { registry } from '../../../src/core/dispatcher.js';
import { firstPageOf } from '../../../src/core/preprocessor-first-page.js';
import { parseOptionsOf } from '../../../src/core/render-options.js';
import { commandCutsOf } from '../../../src/core/style-command.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { descriptionCorpusFiles, firstBlockOf, REPO, SkipCounter } from './corpus-inputs.mjs';

const files = descriptionCorpusFiles();
const skips = new SkipCounter();

const all = (nodes: readonly DescriptiveNode[], out: DescriptiveNode[] = []): DescriptiveNode[] => {
  for (const n of nodes) {
    out.push(n);
    all(n.children, out);
  }
  return out;
};
const pairs = new Map<string, { count: number; example: string }>();
for (const path of files) {
  const block = firstBlockOf(path);
  if ('skipped' in block) {
    skips.add(path, block.skipped);
    continue;
  }
  const { first, source } = block;
  let resolution;
  try {
    resolution = registry.resolve(source, parseOptionsOf({}), commandCutsOf(first.preprocessed, first.source), isBlockEmpty(first));
  } catch (e) {
    skips.add(path, `resolve threw: ${(e as Error).message}`);
    continue;
  }
  if (resolution.plugin.type !== 'description' || resolution.refusal !== undefined) continue;
  const { theme } = buildTheme(firstPageOf(first.preprocessed), undefined, 'description');
  for (const node of all((resolution.ast as DescriptionDiagramAST).nodes)) {
    const entity = node.entity;
    if (entity === undefined || node.leafType !== undefined || node.symbol === 'note' || node.groupType !== undefined) continue;
    const old = node.archimate === true ? ['archimate'] : symbolSNames(node.symbol, theme);
    const now = entity.getUSymbol()?.getSNames();
    const a = old?.join(',') ?? '-';
    const b = now?.join(',') ?? '-';
    if (a === b) continue;
    const key = `${node.symbol}${entity.isGroup() ? ' (group)' : ''}: ${a} -> ${b}`;
    const prev = pairs.get(key);
    pairs.set(key, { count: (prev?.count ?? 0) + 1, example: prev?.example ?? path.slice(REPO.length + 1) });
  }
}
for (const [key, { count, example }] of pairs) console.log(`${count}\t${key}\t${example}`);
skips.report();
console.log(`pairs ${pairs.size}`);
