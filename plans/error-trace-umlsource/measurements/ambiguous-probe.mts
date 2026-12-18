/**
 * Prints the jar's error page text beside ours for every row of `tests/fixtures/error-trace/`.
 *
 * Usage, from the repository root: `npx jiti plans/error-trace-umlsource/measurements/ambiguous-probe.mts`
 *
 * `W` marks a page with the Welcome block. `sync` and `async` are `renderSync` and `render`; a row whose error is in its
 * second block (`<row>_001.svg`) is read from `renderAll`, which both lines then show.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const R = process.cwd();
const D = `${R}/tests/fixtures/error-trace`;
const { render, renderAll, renderSync } = await import(`${R}/src/index.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { errorPageText } = await import(`${R}/tests/helpers/error-page-text.ts`);
const { fixtureIncludeStore } = await import(`${R}/tests/helpers/fixture-include-store.ts`);

/** The gate's store: the `.iuml` files beside the rows first, then the stdlib. */
const base = fixtureIncludeStore();
const isLocal = (p: string) => /^[\w-]+\.iuml$/.test(p) && existsSync(`${D}/${p}`);
const includeStore = {
  ...base,
  has: (p: string) => isLocal(p) || base.has(p),
  get: (p: string) => (isLocal(p) ? readFileSync(`${D}/${p}`, 'utf8') : base.get(p)),
};
const options = { measurer: new DeterministicMeasurer(), includeStore };

function textOf(svg: string): string {
  const { from, listing, label, welcome } = errorPageText(svg);
  return `${welcome ? 'W' : '-'} (line ${from.join(', ')}) ${[...listing, label].join(' | ')}`;
}

for (const file of readdirSync(D).filter((f) => f.endsWith('.puml')).sort()) {
  const row = file.slice(0, -'.puml'.length);
  const source = readFileSync(`${D}/${file}`, 'utf8');
  const second = existsSync(`${D}/${row}_001.svg`);
  const jar = readFileSync(`${D}/${second ? `${row}_001` : row}.svg`, 'utf8');
  const sync = second ? (await renderAll(source, options))[1] : renderSync(source, options);
  const async = second ? sync : await render(source, options);
  const texts = [jar, sync, async].map(textOf);
  console.log(`## ${row}${new Set(texts).size === 1 ? '' : '  DIFFERS'}`);
  console.log(`  jar   ${texts[0]}\n  sync  ${texts[1]}\n  async ${texts[2]}`);
}
