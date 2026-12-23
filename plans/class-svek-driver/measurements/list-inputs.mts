/**
 * csd: prints every distinct golden, dot-cache and fixture input that dispatches to the class engine.
 * An input that throws is left out of the list; each one and their count go to stderr.
 * Usage: npx tsx plans/class-svek-driver/measurements/list-inputs.mts [--shard i/n] > /tmp/csd-inputs.txt
 * One process takes about 80 s; run three shards in parallel and concatenate them.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
const R = resolve(import.meta.dirname, '../../..');
const { buildBlockUmls, isBlockEmpty } = await import(`${R}/src/core/BlockUmlBuilder.ts`);
await import(`${R}/src/index.ts`);
const { registry } = await import(`${R}/src/core/dispatcher.ts`);
const { commandCutsOf } = await import(`${R}/src/core/style-command.ts`);
const { parseOptionsOf } = await import(`${R}/src/core/render-options.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);
const out: string[] = [];
const seen = new Set<string>();
const walk = (d: string, f: string[]) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p, f);
    else if (n.endsWith('.puml')) f.push(p);
  }
};
const files: string[] = [];
for (const g of ['class', 'object'])
  for (const s of readdirSync(`${R}/oracle/goldens/${g}`)) {
    const p = `${R}/oracle/goldens/${g}/${s}/input.puml`;
    if (existsSync(p)) files.push(p);
  }
for (const t of ['activity', 'state', 'class', 'object', 'component', 'usecase', 'unknown']) {
  const d = `${R}/test-results/dot-cache/${t}`;
  if (existsSync(d))
    for (const s of readdirSync(d)) {
      const p = `${d}/${s}/in.puml`;
      if (existsSync(p)) files.push(p);
    }
}
walk(`${R}/tests/fixtures`, files);
const shardAt = process.argv.indexOf('--shard');
const [shard, shards] = (shardAt < 0 ? '0/1' : process.argv[shardAt + 1]!).split('/').map(Number) as [number, number];
let distinct = 0;
let skipped = 0;
for (const p of files) {
  const t = readFileSync(p, 'utf8');
  const h = createHash('sha256').update(t).digest('hex');
  if (seen.has(h)) continue;
  seen.add(h);
  if (distinct++ % shards !== shard) continue;
  try {
    const b = buildBlockUmls(t, { includeStore: fixtureIncludeStore(), filename: 'in.puml' } as any)[0] as any;
    if (!b?.ok) continue;
    const r = registry.resolve(b.source, parseOptionsOf({}), commandCutsOf(b.preprocessed, b.source), isBlockEmpty(b));
    if (r.plugin.type === 'class') out.push(p);
  } catch (e) {
    skipped++;
    console.error(`skipped ${p}: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
  }
}
console.error(`${out.length} inputs, ${skipped} skipped`);
console.log(out.join('\n'));
