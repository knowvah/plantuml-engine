/**
 * dsd: prints every distinct golden, dot-cache and fixture input that dispatches to the description engine.
 * An input that throws is left out of the list; each one and their count go to stderr.
 * Usage: npx tsx plans/description-svek-driver/measurements/list-inputs.mts > /tmp/dsd-inputs.txt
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
for (const s of readdirSync(`${R}/oracle/goldens/description`)) {
  const p = `${R}/oracle/goldens/description/${s}/input.puml`;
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
let skipped = 0;
for (const p of files) {
  const t = readFileSync(p, 'utf8');
  const h = createHash('sha256').update(t).digest('hex');
  if (seen.has(h)) continue;
  seen.add(h);
  try {
    const b = buildBlockUmls(t, { includeStore: fixtureIncludeStore(), filename: 'in.puml' } as any)[0] as any;
    if (!b?.ok) continue;
    const r = registry.resolve(b.source, parseOptionsOf({}), commandCutsOf(b.preprocessed, b.source), isBlockEmpty(b));
    if (r.plugin.type === 'description') out.push(p);
  } catch (e) {
    skipped++;
    console.error(`skipped ${p}: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
  }
}
console.error(`${out.length} inputs, ${skipped} skipped`);
console.log(out.join('\n'));
