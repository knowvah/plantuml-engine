// clst: the jar against the port over a directory of probes, as a one-line summary per side (type, canvas, texts; an
// error page's lines, message, welcome column and listing).
// Usage, from the repo root: npx jiti plans/command-layer-state/measurements/probe.mts <dir>
// Two layouts: <dir>/in/*.puml with the jar's <dir>/out/*.svg (scripts/oracle-render.sh <dir>/out <dir>/in/*.puml), or
// <dir>/*.puml with the .svg beside each, as tests/fixtures/command-layer-state has them.
// An error page's `[From <file>` name, versions and canvas differ by construction, so they are left out.
// Prints `differences: N` and exits 1 when a row differs, throws, or has no oracle.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const R = process.cwd();
const { withJarCompatibleStyleInput } = await import(`${R}/src/core/internal-render-options.ts`);
const { DeterministicMeasurer } = await import(`${R}/src/core/measurer-deterministic.ts`);
const { renderSync } = await import(`${R}/src/index.ts`);
const { errorPageText } = await import(`${R}/tests/helpers/error-page-text.ts`);

/** The printed part of a summary; the comparison reads all of it. */
const SHOWN = 400;
const IS_ERROR_PAGE = /<text\b[^>]*>(?:PlantUML|plantuml-engine)(?: |&#160;)version/u;

/** `ProtectedCommand`'s log version, inside the message. */
const LOG_VERSION = /\(V[^)]*\)/u;

function summaryOf(svg: string): string {
  if (IS_ERROR_PAGE.test(svg)) {
    const { from, label, welcome, listing } = errorPageText(svg);
    return `ERR line ${from.join(' < line ')}: ${label.replace(LOG_VERSION, '(V)')}${welcome ? ' (welcome)' : ''} | ${listing.join(' | ')}`;
  }
  const texts = [...svg.matchAll(/<text[^>]*>(.*?)<\/text>/gs)].map((m) => m[1]!.replaceAll('&#160;', ' '));
  const type = /data-diagram-type="(\w+)"/.exec(svg)?.[1] ?? 'no type';
  const canvas = /viewBox="0 0 ([^"]*)"/.exec(svg)?.[1] ?? 'no viewBox';
  return `${type} ${canvas} ${svg.includes('<a ') ? 'A' : ''} ${texts.join('|')}`;
}

function oursOf(path: string, filename: string): string {
  try {
    const options = withJarCompatibleStyleInput({ measurer: new DeterministicMeasurer(), filename });
    return summaryOf(renderSync(readFileSync(path, 'utf8'), options));
  } catch (e) {
    return `THROW ${e instanceof Error ? (e.stack ?? e.message) : String(e)}`;
  }
}

const dir = process.argv[2];
if (dir === undefined) throw new Error('usage: npx jiti plans/command-layer-state/measurements/probe.mts <dir>');
const split = existsSync(join(dir, 'in'));
const [sources, oracles] = split ? [join(dir, 'in'), join(dir, 'out')] : [dir, dir];
let differences = 0;
for (const f of readdirSync(sources).filter((name) => name.endsWith('.puml')).sort()) {
  const oracle = join(oracles, f.replace(/\.puml$/, '.svg'));
  const jar = existsSync(oracle) ? summaryOf(readFileSync(oracle, 'utf8')) : 'NO ORACLE';
  const ours = oursOf(join(sources, f), f);
  if (ours !== jar) differences++;
  console.log(`${f} ${ours === jar ? 'SAME' : 'DIFF'}\n  jar  ${jar.slice(0, SHOWN)}\n  ours ${ours.slice(0, SHOWN)}`);
}
console.log(`differences: ${differences}`);
process.exit(differences === 0 ? 0 : 1);
