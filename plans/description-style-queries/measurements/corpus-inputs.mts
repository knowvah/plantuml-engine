/**
 * The inputs the dsq measurement scripts read: every `in.puml` under `test-results/dot-cache/{component,usecase,c4}/`,
 * then every `.puml` under `tests/fixtures/`, and each one's first block parsed as `index.ts` hands it to an engine
 * (`core/uml-source-of-block.ts`). A row that does not get that far is answered as a skip with its reason, so a script
 * counts it instead of dropping it silently.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../../src/index.js';
import { buildBlockUmls, type BlockUmlOk } from '../../../src/core/BlockUmlBuilder.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { umlSourceOfBlock } from '../../../src/core/uml-source-of-block.js';
import { fixtureIncludeStore } from '../../../tests/helpers/fixture-include-store.js';

export const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.puml')) out.push(full);
  }
}

/** The cache rows, then the fixtures, each list sorted. */
export function descriptionCorpusFiles(): string[] {
  const files: string[] = [];
  for (const kind of ['component', 'usecase', 'c4']) {
    const dir = join(REPO, 'test-results', 'dot-cache', kind);
    for (const row of readdirSync(dir).sort()) if (existsSync(join(dir, row, 'in.puml'))) files.push(join(dir, row, 'in.puml'));
  }
  walk(join(REPO, 'tests', 'fixtures'), files);
  return files;
}

export type FirstBlock = { first: BlockUmlOk; source: UmlSource } | { skipped: string };

/** The file's first block and its `UmlSource`, or why there is none. */
export function firstBlockOf(path: string): FirstBlock {
  let blocks;
  try {
    blocks = buildBlockUmls(readFileSync(path, 'utf8'), {
      includeStore: fixtureIncludeStore(),
      filename: 'in.puml',
    } as Parameters<typeof buildBlockUmls>[1]);
  } catch (e) {
    return { skipped: `preprocess threw: ${(e as Error).message}` };
  }
  const first = blocks[0];
  if (first === undefined) return { skipped: 'no block' };
  if (!first.ok) return { skipped: 'block not ok' };
  return { first, source: umlSourceOfBlock(first) };
}

/** Counts each skip reason; `report` prints one line per reason. */
export class SkipCounter {
  private readonly counts = new Map<string, number>();

  add(path: string, reason: string): void {
    const key = reason.split(':')[0]!;
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    console.error(`SKIP ${path.slice(REPO.length + 1)} ${reason}`);
  }

  report(): void {
    for (const [reason, count] of [...this.counts].sort()) console.log(`skipped ${count} ${reason}`);
  }
}
